"use client";

import { useQuery, useMutation } from "@apollo/client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ChatWidget } from '@/components/chat-widget';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BookOpen,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  CheckCircle,
  AlertCircle,
  FileDown,
  ArrowRight,
  ArrowLeft,
  CreditCard,
  Wallet,
  Building,
  Lock,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { GET_AVAILABLE_COURSES_QUERY } from "@/lib/graphql/courses";
import {
  GET_MY_REGISTRATIONS_QUERY,
  BULK_REGISTER_FOR_COURSES_MUTATION,
  type Registration,
  type BulkRegistrationInput,
} from "@/lib/graphql/registrations";
import { IS_REGISTRATION_ENABLED_QUERY } from "@/lib/graphql/system-settings";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Course {
  id: number;
  courseCode: string;
  courseName: string;
  description: string;
  creditHours: number;
  semester: string;
  prerequisites: any[];
  isActive: boolean;
}

export default function CoursesPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [selectedCourses, setSelectedCourses] = useState<Course[]>([]);
  const [step, setStep] = useState<"browse" | "review" | "payment" | "success">(
    "browse"
  );
  const [registrationResult, setRegistrationResult] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<"paymob" | "card" | "cash" | "bank">(
    "paymob"
  );
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isProcessingCallback, setIsProcessingCallback] = useState(false);

  // Paymob Configuration
  const PAYMOB_CONFIG = {
    apiKey: "ZXlKaGJHY2lPaUpJVXpVeE1pSXNJblI1Y0NJNklrcFhWQ0o5LmV5SmpiR0Z6Y3lJNklrMWxjbU5vWVc1MElpd2ljSEp2Wm1sc1pWOXdheUk2TVRFd09ESTVPQ3dpYm1GdFpTSTZJbWx1YVhScFlXd2lmUS5LWlVLMG9PWjAxa3dNeE81TlNzUHNueUlac2g0MmJ3THc1S01CblZaVUNmRnNPV3VaQkk5T3Q2VmVCSDhUTm0xT2ppVGdZbjk3cE1za3dDWV9DSDlYUQ==",
    integrationId: "5404642",
    iframeId: "981177"
  };

  // Current semester/year
  const currentSemester = "winter";
  const currentYear = 2025;
  const pricePerCreditHour = 525.5;

  const {
    data: coursesData,
    loading: coursesLoading,
    error: coursesError,
  } = useQuery(GET_AVAILABLE_COURSES_QUERY);

  const { data: registrationsData, loading: registrationsLoading } = useQuery(
    GET_MY_REGISTRATIONS_QUERY
  );

  const { data: registrationStatusData, loading: registrationStatusLoading } =
    useQuery(IS_REGISTRATION_ENABLED_QUERY);

  const [bulkRegister, { loading: bulkRegistering }] = useMutation(
    BULK_REGISTER_FOR_COURSES_MUTATION,
    {
      refetchQueries: [GET_MY_REGISTRATIONS_QUERY],
      onCompleted: (data) => {
        const registrationData = {
          courses: selectedCourses,
          semester: currentSemester,
          year: currentYear,
          totalCreditHours,
          totalPrice,
          registrationDate: new Date().toISOString(),
          registrations: data.bulkRegisterForCourses,
        };
        setRegistrationResult(registrationData);
        setStep("success");
        setIsProcessingCallback(false);
        toast.success("Successfully registered for Selected courses!");
      },
      onError: (error) => {
        setIsProcessingCallback(false);
        toast.error(error.message || "Registration failed");
      },
    }
  );

  // Handle Paymob callback on component mount and page visibility changes
  useEffect(() => {
    const handlePaymobCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      
      // Check if this is a Paymob callback by looking for any Paymob-specific parameters
      const hasPaymobParams = urlParams.has('success') || 
                              urlParams.has('txn_response_code') || 
                              urlParams.has('id') || 
                              urlParams.has('hmac') ||
                              urlParams.has('order') ||
                              urlParams.has('merchant_order_id');
      
      if (!hasPaymobParams) return;

      const storedData = localStorage.getItem('pending_registration');
      
      if (!storedData) {
        // Check if we should show a manual verification option
        if (urlParams.has('success') || urlParams.has('txn_response_code')) {
          const success = urlParams.get('success');
          const txnResponseCode = urlParams.get('txn_response_code');
          const orderId = urlParams.get('order') || urlParams.get('id');
          
          if (success === 'true' || txnResponseCode === 'APPROVED') {
            toast.error(`Payment completed but registration data not found. Order ID: ${orderId}. Please contact support.`);
          }
        }
        window.history.replaceState({}, '', '/courses');
        return;
      }

      try {
        // Show loading immediately when we detect callback
        setIsProcessingCallback(true);
        
        const registrationData = JSON.parse(storedData);
        
        // Log all URL parameters for debugging (helpful for development)
        console.log('Paymob callback URL parameters:', Object.fromEntries(urlParams));
        
        // Paymob sends different parameters based on payment status
        const success = urlParams.get('success');
        const txnResponseCode = urlParams.get('txn_response_code');
        const pending = urlParams.get('pending');
        const orderId = urlParams.get('id') || urlParams.get('order');
        const merchantOrderId = urlParams.get('merchant_order_id');
        
        // Verify this is our order
        if (merchantOrderId && !merchantOrderId.includes(registrationData.orderId.toString())) {
          console.log('Order ID mismatch:', { merchantOrderId, storedOrderId: registrationData.orderId });
        }
        
        // Check for successful payment
        const isPaymentSuccessful = success === 'true' || 
                                     success === 'TRUE' || 
                                     txnResponseCode === 'APPROVED' ||
                                     txnResponseCode === 'approved' ||
                                     txnResponseCode === 'SUCCESS' ||
                                     (pending === 'false' && orderId);

        const isPaymentPending = pending === 'true' || pending === 'TRUE';
        const isPaymentFailed = success === 'false' || success === 'FALSE';
        
        console.log('Payment status:', { 
          success, 
          txnResponseCode, 
          pending, 
          isPaymentSuccessful, 
          isPaymentPending,
          isPaymentFailed 
        });
        
        if (isPaymentSuccessful) {
          setIsProcessingPayment(true);
          setPaymentMethod('paymob');
          setSelectedCourses(registrationData.courses);
          
          toast.success(`Payment of ${registrationData.totalPrice.toFixed(2)} EGP processed successfully via Paymob!`);

          await new Promise((resolve) => setTimeout(resolve, 1500));

          await bulkRegister({
            variables: {
              bulkRegisterInput: {
                courseIds: registrationData.courseIds,
                semester: currentSemester,
                year: currentYear,
              },
            },
          });

          localStorage.removeItem('pending_registration');
        } else if (isPaymentPending) {
          toast.info('Payment is pending. Please wait for confirmation or contact support.');
          setIsProcessingCallback(false);
          // Don't remove pending registration yet in case payment completes
        } else if (isPaymentFailed) {
          toast.error('Payment was declined or cancelled. Please try again.');
          localStorage.removeItem('pending_registration');
          setIsProcessingCallback(false);
        } else {
          // Unknown status - be cautious
          toast.warning('Payment status unclear. Please check with support if you completed payment.');
          setIsProcessingCallback(false);
          // Keep the pending registration for now
        }
        
        setIsProcessingPayment(false);
        window.history.replaceState({}, '', '/courses');
        
      } catch (error: any) {
        console.error('Error processing Paymob callback:', error);
        toast.error('Failed to process registration: ' + error.message);
        setIsProcessingPayment(false);
        setIsProcessingCallback(false);
        // Don't remove pending registration on error - might be transient
      }
    };

    // Run callback handler on mount
    handlePaymobCallback();

    // Listen for page visibility changes (when user returns to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Page became visible - check for pending payment again
        handlePaymobCallback();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Listen for storage events (when localStorage changes in another tab)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'pending_registration' && !e.newValue) {
        // Pending registration was cleared in another tab
        window.location.reload();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [bulkRegister, currentSemester, currentYear]);

  // Clean up old pending registrations (older than 24 hours)
  useEffect(() => {
    const storedData = localStorage.getItem('pending_registration');
    if (storedData) {
      try {
        const data = JSON.parse(storedData);
        const hoursSinceCreation = (Date.now() - data.timestamp) / (1000 * 60 * 60);
        
        if (hoursSinceCreation > 24) {
          localStorage.removeItem('pending_registration');
        }
      } catch (error) {
        localStorage.removeItem('pending_registration');
      }
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push("/login");
      } else if (user?.role === "admin") {
        router.push("/admin/panel");
      }
    }
  }, [authLoading, isAuthenticated, user, router]);

  const totalCreditHours = selectedCourses.reduce(
    (sum, course) => sum + course.creditHours,
    0
  );
  const totalPrice = totalCreditHours * pricePerCreditHour;

  if (authLoading || isProcessingCallback) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">
            {isProcessingCallback ? "Processing your payment..." : "Loading..."}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || user?.role === "admin") {
    return null;
  }

  if (authLoading || coursesLoading || registrationsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading courses...</p>
        </div>
      </div>
    );
  }

  if (coursesError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-center text-destructive">
              Error loading courses: {coursesError.message}
            </p>
            <Button
              onClick={() => router.push("/dashboard")}
              className="w-full mt-4"
            >
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const courses = coursesData?.getAvailableCourses || [];
  const registrations: Registration[] =
    registrationsData?.getMyRegistrations || [];
  const isRegistrationEnabled =
    registrationStatusData?.isRegistrationEnabled ?? true;

  const registeredCourseIds = registrations
    .filter((reg) => !reg.isDropped)
    .map((reg) => reg.course.id);

  const filteredCourses = courses.filter((course: Course) => {
    const matchesSearch =
      course.courseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.courseCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSemester =
      semesterFilter === "all" || course.semester === semesterFilter;
    return matchesSearch && matchesSemester && course.isActive;
  });

  const toggleCourseSelection = (course: Course) => {
    if (!isRegistrationEnabled) {
      toast.error(
        "Course registration is currently disabled by the administration. Please check back later."
      );
      return;
    }

    const isSelected = selectedCourses.some((c) => c.id === course.id);
    if (isSelected) {
      setSelectedCourses(selectedCourses.filter((c) => c.id !== course.id));
      toast.info(`Removed ${course.courseName} from cart`);
    } else {
      const newTotal = totalCreditHours + course.creditHours;
      if (newTotal > 18) {
        toast.error(
          `Cannot add course. Maximum 18 credit hours per semester. Current: ${totalCreditHours}, Adding: ${course.creditHours}`
        );
        return;
      }
      setSelectedCourses([...selectedCourses, course]);
      toast.success(`Added ${course.courseName} to cart`);
    }
  };

  const handleProceedToReview = () => {
    if (selectedCourses.length === 0) {
      toast.error("Please select at least one course");
      return;
    }
    setStep("review");
  };

  const handleProceedToPayment = () => {
    setStep("payment");
  };

  const initiatePaymobPayment = async () => {
    setIsProcessingPayment(true);
    
    try {
      toast.info("Initializing Paymob payment...");
      
      const baseUrl = window.location.origin;
      const callbackUrl = `${baseUrl}/courses`;
      
      // Step 1: Get authentication token
      const authResponse = await fetch('https://accept.paymob.com/api/auth/tokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: PAYMOB_CONFIG.apiKey
        })
      });

      const authData = await authResponse.json();
      const authToken = authData.token;

      if (!authToken) {
        throw new Error('Failed to get auth token from Paymob');
      }

      // Step 2: Create order
      const orderResponse = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          auth_token: authToken,
          delivery_needed: "false",
          amount_cents: Math.round(totalPrice * 100),
          currency: "EGP",
          merchant_order_id: `REG_${Date.now()}`,
          items: selectedCourses.map((course) => ({
            name: course.courseName,
            amount_cents: Math.round(course.creditHours * pricePerCreditHour * 100),
            description: course.description,
            quantity: 1
          }))
        })
      });

      const orderData = await orderResponse.json();
      const orderId = orderData.id;

      if (!orderId) {
        throw new Error('Failed to create order on Paymob');
      }

      // Store registration data before redirect
      const registrationData = {
        courseIds: selectedCourses.map(c => c.id),
        courses: selectedCourses,
        totalPrice,
        totalCreditHours,
        orderId,
        timestamp: Date.now()
      };
      
      localStorage.setItem('pending_registration', JSON.stringify(registrationData));

      // Step 3: Get payment token
      const paymentKeyResponse = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          auth_token: authToken,
          amount_cents: Math.round(totalPrice * 100),
          expiration: 3600,
          order_id: orderId,
          billing_data: {
            email: user?.email || "student@example.com",
            first_name: user?.firstName || "Student",
            last_name: user?.lastName || "User",
            phone_number: "+20100000000",
            apartment: "NA",
            floor: "NA",
            street: "NA",
            building: "NA",
            shipping_method: "NA",
            postal_code: "NA",
            city: "Cairo",
            country: "EG",
            state: "NA"
          },
          currency: "EGP",
          integration_id: parseInt(PAYMOB_CONFIG.integrationId),
          redirection_url: callbackUrl
        })
      });

      const paymentKeyData = await paymentKeyResponse.json();
      const paymentToken = paymentKeyData.token;

      if (!paymentToken) {
        throw new Error('Failed to get payment token from Paymob');
      }

      // Step 4: Redirect to Paymob payment page
      const iframeUrl = `https://accept.paymob.com/api/acceptance/iframes/${PAYMOB_CONFIG.iframeId}?payment_token=${paymentToken}`;

      toast.success("Redirecting to Paymob payment gateway...");
      
      setTimeout(() => {
        window.location.href = iframeUrl;
      }, 1000);
      
    } catch (error: any) {
      console.error('Paymob payment error:', error);
      toast.error(error.message || 'Failed to initialize Paymob payment. Please try again.');
      setIsProcessingPayment(false);
      localStorage.removeItem('pending_registration');
    }
  };

  const handlePayment = async () => {
    if (paymentMethod === 'paymob') {
      await initiatePaymobPayment();
      return;
    }

    // Simulate payment for other methods
    setIsProcessingPayment(true);
    await new Promise((resolve) => setTimeout(resolve, 2500));
    toast.success(
      `Payment of ${totalPrice.toFixed(2)} EGP processed successfully via ${paymentMethod}!`
    );

    try {
      const courseIds = selectedCourses.map((course) => course.id);
      await bulkRegister({
        variables: {
          bulkRegisterInput: {
            courseIds,
            semester: currentSemester,
            year: currentYear,
          },
        },
      });
    } catch (error: any) {
      console.error("Bulk registration error:", error);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleConfirmRegistration = async () => {
    handleProceedToPayment();
  };

  const generatePDF = () => {
    if (!registrationResult) return;
  
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to download PDF");
      return;
    }
  
    const formatCurrency = (amount: number) => amount.toFixed(2) + " EGP";
    
    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    };
  
    const formatDateTime = (date: Date) => {
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };
  
    const getPaymentMethodDisplay = (method: string) => {
      return method === "paymob" ? "Paymob (Online Payment)" :
             method === "card" ? "Credit/Debit Card" : 
             method === "cash" ? "Cash Payment" : 
             "Bank Transfer";
    };
  
    const semesterDisplay = registrationResult.semester.charAt(0).toUpperCase() + 
                           registrationResult.semester.slice(1) + ' ' + 
                           registrationResult.year;
  
    const totalCredits = registrationResult.courses.reduce((sum: number, c: Course) => sum + c.creditHours, 0);
    const totalAmount = totalCredits * pricePerCreditHour;
  
    const coursesHTML = registrationResult.courses.map((course: Course) => {
      const coursePrice = course.creditHours * pricePerCreditHour;
      return `
        <div class="item">
          <div class="item-details">
            <div class="item-name">${course.courseCode}</div>
            <div class="item-meta" style="font-weight: 600; color: #111827; margin: 4px 0;">${course.courseName}</div>
            <div class="item-meta">${course.description}</div>
          </div>
          <div class="item-price">
            <div style="font-size: 13px; color: #6b7280; margin-bottom: 4px;">${course.creditHours} Credits</div>
            <div>${formatCurrency(coursePrice)}</div>
          </div>
        </div>
      `;
    }).join('');
  
    const html = `
  <!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Course Registration Receipt</title>
      <style>
          * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
          }
  
          body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
              animation: fadeIn 0.5s ease-in;
          }
  
          @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
          }
  
          .receipt-container {
              background: white;
              max-width: 480px;
              width: 100%;
              border-radius: 16px;
              box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
              overflow: hidden;
              animation: slideUp 0.6s ease-out;
          }
  
          @keyframes slideUp {
              from {
                  transform: translateY(30px);
                  opacity: 0;
              }
              to {
                  transform: translateY(0);
                  opacity: 1;
              }
          }
  
          .receipt-header {
              background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
              color: white;
              padding: 32px 24px;
              text-align: center;
          }
  
          .company-logo {
              width: 60px;
              height: 60px;
              background: white;
              border-radius: 12px;
              margin: 0 auto 16px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 28px;
              font-weight: bold;
              color: #2563eb;
              box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          }
  
          .company-name {
              font-size: 24px;
              font-weight: 700;
              margin-bottom: 4px;
          }
  
          .company-tagline {
              font-size: 14px;
              opacity: 0.9;
          }
  
          .receipt-body {
              padding: 24px;
          }
  
          .receipt-info {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 16px;
              margin-bottom: 24px;
              padding-bottom: 24px;
              border-bottom: 2px dashed #e5e7eb;
          }
  
          .info-block {
              display: flex;
              flex-direction: column;
          }
  
          .info-label {
              font-size: 11px;
              text-transform: uppercase;
              color: #6b7280;
              font-weight: 600;
              letter-spacing: 0.5px;
              margin-bottom: 4px;
          }
  
          .info-value {
              font-size: 15px;
              color: #111827;
              font-weight: 600;
          }
  
          .items-section {
              margin-bottom: 24px;
          }
  
          .section-title {
              font-size: 12px;
              text-transform: uppercase;
              color: #6b7280;
              font-weight: 700;
              letter-spacing: 0.5px;
              margin-bottom: 16px;
          }
  
          .item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px 0;
              border-bottom: 1px solid #f3f4f6;
          }
  
          .item:last-child {
              border-bottom: none;
          }
  
          .item-details {
              flex: 1;
          }
  
          .item-name {
              font-size: 15px;
              color: #111827;
              font-weight: 600;
              margin-bottom: 4px;
          }
  
          .item-meta {
              font-size: 13px;
              color: #6b7280;
          }
  
          .item-price {
              font-size: 15px;
              color: #111827;
              font-weight: 700;
              margin-left: 16px;
              text-align: right;
          }
  
          .totals-section {
              padding-top: 24px;
              border-top: 2px solid #e5e7eb;
          }
  
          .total-row {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 8px 0;
          }
  
          .total-label {
              font-size: 14px;
              color: #6b7280;
          }
  
          .total-value {
              font-size: 14px;
              color: #111827;
              font-weight: 600;
          }
  
          .final-total {
              margin-top: 12px;
              padding-top: 16px;
              border-top: 2px solid #e5e7eb;
          }
  
          .final-total .total-label {
              font-size: 16px;
              font-weight: 700;
              color: #111827;
          }
  
          .final-total .total-value {
              font-size: 20px;
              font-weight: 800;
              color: #2563eb;
          }
  
          .receipt-footer {
              background: #f9fafb;
              padding: 24px;
              text-align: center;
              border-top: 1px solid #e5e7eb;
          }
  
          .thank-you {
              font-size: 16px;
              font-weight: 700;
              color: #111827;
              margin-bottom: 8px;
          }
  
          .footer-text {
              font-size: 13px;
              color: #6b7280;
              line-height: 1.6;
          }
  
          .print-button {
              background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
              color: white;
              border: none;
              padding: 12px 32px;
              border-radius: 8px;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              margin-top: 16px;
              transition: transform 0.2s, box-shadow 0.2s;
              box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
          }
  
          .print-button:hover {
              transform: translateY(-2px);
              box-shadow: 0 6px 16px rgba(37, 99, 235, 0.4);
          }
  
          .print-button:active {
              transform: translateY(0);
          }
  
          @media print {
              body {
                  background: white;
                  padding: 0;
              }
  
              .receipt-container {
                  box-shadow: none;
                  border-radius: 0;
                  max-width: 100%;
              }
  
              .print-button {
                  display: none;
              }
          }
  
          @media (max-width: 480px) {
              .receipt-info {
                  grid-template-columns: 1fr;
              }
          }
      </style>
  </head>
  <body>
      <div class="receipt-container">
          <div class="receipt-header">
              <div class="company-logo">
    <img src="mam-logo3.png" alt="MA Logo" />
</div>
              <div class="company-name">Modern Academy</div>
              <div class="company-tagline">Academic Registration System</div>
          </div>
  
          <div class="receipt-body">
              <div class="receipt-info">
                  <div class="info-block">
                      <span class="info-label">Registration Date</span>
                      <span class="info-value">${formatDate(registrationResult.registrationDate)}</span>
                  </div>
                  <div class="info-block">
                      <span class="info-label">Semester</span>
                      <span class="info-value">${semesterDisplay}</span>
                  </div>
                  <div class="info-block">
                      <span class="info-label">Student Email</span>
                      <span class="info-value">${user?.email || "Student"}</span>
                  </div>
                  <div class="info-block">
                      <span class="info-label">Payment Method</span>
                      <span class="info-value">${getPaymentMethodDisplay(paymentMethod)}</span>
                  </div>
              </div>
  
              <div class="items-section">
                  <div class="section-title">Registered Courses</div>
                  ${coursesHTML}
              </div>
  
              <div class="totals-section">
                  <div class="total-row">
                      <span class="total-label">Total Credit Hours:</span>
                      <span class="total-value">${totalCredits} Credits</span>
                  </div>
                  <div class="total-row">
                      <span class="total-label">Price per Credit:</span>
                      <span class="total-value">${formatCurrency(pricePerCreditHour)}</span>
                  </div>
                  <div class="total-row">
                      <span class="total-label">Transaction Date:</span>
                      <span class="total-value">${formatDateTime(new Date())}</span>
                  </div>
                  <div class="total-row">
                      <span class="total-label">Payment Status:</span>
                      <span class="total-value" style="color: #059669; font-weight: 700;">PAID</span>
                  </div>
                  <div class="total-row final-total">
                      <span class="total-label">Total Amount:</span>
                      <span class="total-value">${formatCurrency(totalAmount)}</span>
                  </div>
              </div>
          </div>
  
          <div class="receipt-footer">
              <div class="thank-you">Registration Successful!</div>
              <div class="footer-text">This is an official registration receipt. For questions, please contact the registrar's office.</div>
              <button class="print-button" onclick="window.print()">🖨️ Print Receipt</button>
          </div>
      </div>
  </body>
  </html>
    `;
  
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleStartOver = () => {
    setSelectedCourses([]);
    setStep("browse");
    setRegistrationResult(null);
  };

  if (step === "success" && registrationResult) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-primary text-primary-foreground border-b">
          <div className="container mx-auto px-4 py-6">
            <h1 className="text-3xl font-serif font-bold">
              Registration Complete!
            </h1>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <Card className="max-w-4xl mx-auto">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="h-10 w-10 text-green-600" />
              </div>
              <CardTitle className="text-2xl">
                Successfully Registered for {registrationResult.courses.length}{" "}
                Course(s)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-secondary/50 rounded-lg p-6 mb-6">
                <h3 className="font-semibold text-lg mb-4">
                  Registration Summary
                </h3>
                <div className="space-y-3">
                  {registrationResult.courses.map((course: Course) => (
                    <div
                      key={course.id}
                      className="flex justify-between items-center pb-3 border-b last:border-0"
                    >
                      <div>
                        <p className="font-medium">{course.courseName}</p>
                        <p className="text-sm text-muted-foreground">
                          {course.courseCode}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">
                          {course.creditHours} Credits
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {(course.creditHours * pricePerCreditHour).toFixed(2)}{" "}
                          EGP
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t mt-4 pt-4">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span>Total</span>
                    <div className="text-right">
                      <p>{totalCreditHours} Credit Hours</p>
                      <p className="text-primary">
                        {totalPrice.toFixed(2)} EGP
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Payment Confirmed
                </h3>
                <div className="space-y-2 text-sm text-green-800">
                  <div className="flex justify-between">
                    <span>Payment Method:</span>
                    <span className="font-medium capitalize">
                      {paymentMethod === "paymob"
                        ? "Paymob (Online Payment)"
                        : paymentMethod === "card"
                          ? "Credit/Debit Card"
                          : paymentMethod === "cash"
                            ? "Cash Payment"
                            : "Bank Transfer"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Amount Paid:</span>
                    <span className="font-medium">
                      {totalPrice.toFixed(2)} EGP
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Status:</span>
                    <span className="font-bold text-green-600">PAID</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  onClick={generatePDF}
                  className="w-full"
                  size="lg"
                  variant="default"
                >
                  <FileDown className="mr-2 h-5 w-5" />
                  Download Registration Receipt (PDF)
                </Button>
                <Button
                  onClick={() => router.push("/dashboard")}
                  className="w-full"
                  size="lg"
                  variant="outline"
                >
                  Go to Dashboard
                </Button>
                <Button
                  onClick={handleStartOver}
                  className="w-full"
                  variant="ghost"
                >
                  Register for More Courses
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (step === "payment") {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-primary text-primary-foreground border-b">
          <div className="container mx-auto px-4 py-6">
            <h1 className="text-3xl font-serif font-bold">Payment</h1>
            <p className="text-primary-foreground/80 mt-1">
              Complete your payment to finalize registration
            </p>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Select Payment Method</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div
                    onClick={() => setPaymentMethod("paymob")}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all relative ${
                      paymentMethod === "paymob"
                        ? "border-primary bg-primary/5 shadow-lg"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="absolute top-1 right-2">
                      <Badge className="bg-green-500 text-white">Recommended</Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          paymentMethod === "paymob"
                            ? "bg-primary text-primary-foreground"
                            : "bg-gradient-to-br from-purple-500 to-pink-500 text-white"
                        }`}
                      >
                        <CreditCard className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">Paymob Payment</h3>
                        <p className="text-sm text-muted-foreground">
                          Secure online payment gateway - Cards, Wallets & More
                        </p>
                      </div>
                      {paymentMethod === "paymob" && (
                        <CheckCircle className="h-5 w-5 text-primary" />
                      )}
                    </div>

                    {paymentMethod === "paymob" && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="bg-blue-50 rounded-lg p-3 mb-3">
                          <div className="flex items-start gap-2">
                            <ExternalLink className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                            <div className="text-sm text-blue-900">
                              <p className="font-medium">Secure Redirect</p>
                              <p className="text-blue-700">
                                You'll be redirected to Paymob's secure payment page and returned automatically
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span>Credit & Debit Cards</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span>Mobile Wallets (Vodafone Cash, etisalat cash, etc.)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span>Installment Plans Available</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* <div
                    onClick={() => setPaymentMethod("card")}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      paymentMethod === "card"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          paymentMethod === "card"
                            ? "bg-primary text-primary-foreground"
                            : "bg-white"
                        }`}
                      >
                        <CreditCard className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold">Credit/Debit Card</h3>
                        <p className="text-sm text-muted-foreground">
                          Pay securely with your card
                        </p>
                      </div>
                      {paymentMethod === "card" && (
                        <CheckCircle className="h-5 w-5 text-primary" />
                      )}
                    </div>

                    {paymentMethod === "card" && (
                      <div className="mt-4 space-y-3 pt-4 border-t">
                        <div>
                          <label className="text-sm font-medium">
                            Card Number
                          </label>
                          <Input
                            placeholder="1234 5678 9012 3456"
                            className="mt-1"
                            defaultValue="4532 1234 5678 9010"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-sm font-medium">
                              Expiry Date
                            </label>
                            <Input
                              placeholder="MM/YY"
                              className="mt-1"
                              defaultValue="12/25"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">CVV</label>
                            <Input
                              placeholder="123"
                              className="mt-1"
                              defaultValue="123"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div> */}

                  <div
                    onClick={() => setPaymentMethod("cash")}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      paymentMethod === "cash"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          paymentMethod === "cash"
                            ? "bg-primary text-primary-foreground"
                            : "bg-white"
                        }`}
                      >
                        <Wallet className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold">Cash Payment</h3>
                        <p className="text-sm text-muted-foreground">
                          Pay at the registrar's office
                        </p>
                      </div>
                      {paymentMethod === "cash" && (
                        <CheckCircle className="h-5 w-5 text-primary" />
                      )}
                    </div>
                  </div>

                  <div
                    onClick={() => setPaymentMethod("bank")}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      paymentMethod === "bank"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          paymentMethod === "bank"
                            ? "bg-primary text-primary-foreground"
                            : "bg-white"
                        }`}
                      >
                        <Building className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold">Bank Transfer</h3>
                        <p className="text-sm text-muted-foreground">
                          Transfer directly from your bank
                        </p>
                      </div>
                      {paymentMethod === "bank" && (
                        <CheckCircle className="h-5 w-5 text-primary" />
                      )}
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-2">
                    <Lock className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-900">
                      <p className="font-medium">Secure Payment</p>
                      <p className="text-blue-700">
                        Your payment information is encrypted and secure.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card className="sticky top-4">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Courses</span>
                      <span className="font-medium">
                        {selectedCourses.length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Total Credits
                      </span>
                      <span className="font-medium">{totalCreditHours}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Price per Credit
                      </span>
                      <span className="font-medium">
                        {pricePerCreditHour.toFixed(2)} EGP
                      </span>
                    </div>
                    <div className="border-t pt-3 flex justify-between">
                      <span className="font-bold">Total Amount</span>
                      <span className="font-bold text-primary text-lg">
                        {totalPrice.toFixed(2)} EGP
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    <Button
                      onClick={handlePayment}
                      className="w-full"
                      size="lg"
                      disabled={isProcessingPayment}
                    >
                      {isProcessingPayment ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                          {paymentMethod === "paymob" 
                            ? "Redirecting to Paymob..."
                            : "Processing Payment..."}
                        </>
                      ) : (
                        <>
                          {paymentMethod === "paymob" ? (
                            <>
                              <ExternalLink className="mr-2 h-4 w-4" />
                              Pay with Paymob
                            </>
                          ) : (
                            <>
                              <Lock className="mr-2 h-4 w-4" />
                              Pay {totalPrice.toFixed(2)} EGP
                            </>
                          )}
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setStep("review")}
                      className="w-full"
                      disabled={isProcessingPayment}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back to Review
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (step === "review") {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-primary text-primary-foreground border-b">
          <div className="container mx-auto px-4 py-6">
            <h1 className="text-3xl font-serif font-bold">Review & Confirm</h1>
            <p className="text-primary-foreground/80 mt-1">
              {currentSemester.charAt(0).toUpperCase() +
                currentSemester.slice(1)}{" "}
              Semester {currentYear}
            </p>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>
                  Selected Courses ({selectedCourses.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {selectedCourses.map((course) => (
                    <div
                      key={course.id}
                      className="flex items-start justify-between p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">{course.courseCode}</Badge>
                          <Badge variant="outline">
                            {course.creditHours} Credits
                          </Badge>
                        </div>
                        <h3 className="font-semibold text-lg">
                          {course.courseName}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {course.description}
                        </p>
                        {course.prerequisites?.length > 0 && (
                          <div className="mt-2">
                            <p className="text-sm font-medium">
                              Prerequisites:
                            </p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {course.prerequisites.map((prereq: any) => (
                                <Badge
                                  key={prereq.id}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {prereq.courseCode}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-lg font-bold text-primary">
                          {(course.creditHours * pricePerCreditHour).toFixed(2)}{" "}
                          EGP
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleCourseSelection(course)}
                          className="mt-2"
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-secondary/50 rounded-lg p-6 mt-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-lg">
                      <span>Total Credit Hours:</span>
                      <span className="font-bold">{totalCreditHours} / 18</span>
                    </div>
                    <div className="flex justify-between text-lg">
                      <span>Price per Credit Hour:</span>
                      <span>{pricePerCreditHour.toFixed(2)} EGP</span>
                    </div>
                    <div className="border-t pt-3 flex justify-between text-xl font-bold">
                      <span>Total Amount:</span>
                      <span className="text-primary">
                        {totalPrice.toFixed(2)} EGP
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => setStep("browse")}
                    size="lg"
                    className="flex-1"
                  >
                    <ArrowLeft className="mr-2 h-5 w-5" />
                    Back to Browse
                  </Button>
                  <Button
                    onClick={handleConfirmRegistration}
                    size="lg"
                    className="flex-1"
                  >
                    Proceed to Payment
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="bg-primary text-primary-foreground border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold">
                Course Registration
              </h1>
              <p className="text-primary-foreground/80 mt-1">
                {currentSemester.charAt(0).toUpperCase() +
                  currentSemester.slice(1)}{" "}
                Semester {currentYear}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => router.push("/dashboard")}
            >
              Back to Dashboard
            </Button>
          </div>
          <ChatWidget />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {!isRegistrationEnabled && (
          <Alert variant="destructive" className="mb-6">
            <Lock className="h-5 w-5" />
            <AlertTitle className="text-lg font-semibold">
              Course Registration Currently Unavailable
            </AlertTitle>
            <AlertDescription className="text-base mt-2">
              Course registration has been temporarily disabled by the
              administration. You can browse available courses, but you cannot
              register at this time. Please check back later or Visit the
              registrar's office for more information(Required!!).
            </AlertDescription>
          </Alert>
        )}

        <div className="mb-6 flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by course name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Select value={semesterFilter} onValueChange={setSemesterFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by semester" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Semesters</SelectItem>
                <SelectItem value="winter">Winter</SelectItem>
                <SelectItem value="summer">Summer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course: Course) => {
            const isRegistered = registeredCourseIds.includes(course.id);
            const isSelected = selectedCourses.some((c) => c.id === course.id);

            return (
              <Card
                key={course.id}
                className={`hover:shadow-lg transition-shadow ${
                  isSelected ? "ring-2 ring-primary" : ""
                }`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="secondary">{course.courseCode}</Badge>
                    <Badge variant="outline">
                      {course.semester.charAt(0).toUpperCase() +
                        course.semester.slice(1)}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">{course.courseName}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {course.description}
                  </p>

                  <div className="flex items-center gap-4 text-sm mb-4">
                    <div className="flex items-center gap-1">
                      <BookOpen className="h-4 w-4" />
                      <span>{course.creditHours} Credits</span>
                    </div>
                    <div className="text-primary font-semibold">
                      {(course.creditHours * pricePerCreditHour).toFixed(2)} EGP
                    </div>
                  </div>

                  {course.prerequisites?.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-medium mb-1">Prerequisites:</p>
                      <div className="flex flex-wrap gap-1">
                        {course.prerequisites.map((prereq: any) => (
                          <Badge
                            key={prereq.id}
                            variant="outline"
                            className="text-xs"
                          >
                            {prereq.courseCode}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {isRegistered ? (
                    <Button variant="secondary" className="w-full" disabled>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Already Registered
                    </Button>
                  ) : !isRegistrationEnabled ? (
                    <Button variant="secondary" className="w-full" disabled>
                      <Lock className="h-4 w-4 mr-2" />
                      Registration Disabled
                    </Button>
                  ) : (
                    <Button
                      onClick={() => toggleCourseSelection(course)}
                      className="w-full"
                      variant={isSelected ? "destructive" : "default"}
                    >
                      {isSelected ? (
                        <>
                          <Minus className="h-4 w-4 mr-2" />
                          Remove from Cart
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 mr-2" />
                          Add to Cart
                        </>
                      )}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredCourses.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              No courses found matching your criteria
            </p>
          </div>
        )}
      </main>

      {selectedCourses.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t shadow-lg z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  <span className="font-semibold">
                    {selectedCourses.length} Course(s) Selected
                  </span>
                </div>
                <div className="text-sm">
                  <span className="text-muted-foreground">Total Credits:</span>
                  <span className="font-bold ml-1">
                    {totalCreditHours} / 18
                  </span>
                </div>
                <div className="text-sm">
                  <span className="text-muted-foreground">Total Price:</span>
                  <span className="font-bold text-primary ml-1">
                    {totalPrice.toFixed(2)} EGP
                  </span>
                </div>
              </div>
              <Button onClick={handleProceedToReview} size="lg">
                Proceed to Review
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}