"use client";

import { useQuery, useMutation } from "@apollo/client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ChatWidget } from '@/components/chat-widget';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  ShieldCheck,
  Info,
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
  // Handle Paymob callback on component mount and page visibility changes
  // Handle Paymob callback on component mount and page visibility changes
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

        // Check if the payment was redirected from PayMob's success/confirmation pages
        // PayMob can redirect through multiple URLs or might not set referrer
        const referrer = document.referrer;
        const isFromPaymobPage = !referrer || // Empty referrer after redirect is acceptable
          referrer.includes('mam.modern-academy.edu.eg') ||
          referrer.includes('paymobsolutions.com') ||
          referrer.includes('paymob.com') ||
          referrer.includes('accept.paymob');

        console.log('Payment referrer check:', {
          referrer,
          isFromPaymobPage
        });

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

        // Check for successful payment based on PayMob parameters
        // Referrer check is secondary - main check is the success parameters
        const hasSuccessParams = success === 'true' ||
          success === 'TRUE' ||
          txnResponseCode === 'APPROVED' ||
          txnResponseCode === 'approved' ||
          txnResponseCode === 'SUCCESS';

        const isPaymentSuccessful = hasSuccessParams && isFromPaymobPage;

        // Check for explicit failure
        const hasFailureParams = success === 'false' ||
          success === 'FALSE' ||
          txnResponseCode === 'DECLINED' ||
          txnResponseCode === 'declined';

        const isPaymentPending = pending === 'true' || pending === 'TRUE';
        const isPaymentFailed = hasFailureParams;

        console.log('Payment status:', {
          success,
          txnResponseCode,
          pending,
          referrer,
          isFromPaymobPage,
          hasSuccessParams,
          hasFailureParams,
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
          toast.error('Payment was declined or cancelled by the payment gateway.');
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-blue-950 dark:to-indigo-950">
        {/* Animated Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-400/10 rounded-full blur-3xl animate-pulse delay-500" />
        </div>

        {/* Header */}
        <header className="relative bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 sticky top-0 z-50">
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl blur-lg opacity-50 animate-pulse" />
                <div className="relative h-14 w-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                  <CheckCircle className="h-7 w-7 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                  Registration Complete!
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Your courses have been successfully registered
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="relative container mx-auto px-6 py-12 max-w-5xl">
          {/* Success Animation Card */}
          <div className="mb-8 text-center animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-4 rounded-full shadow-2xl shadow-green-500/30 mb-6">
              <div className="relative">
                <div className="absolute inset-0 bg-white rounded-full animate-ping opacity-75" />
                <CheckCircle className="relative h-6 w-6" />
              </div>
              <span className="text-lg font-semibold">Payment Successful</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Successfully Registered for {registrationResult.courses.length} Course{registrationResult.courses.length !== 1 ? 's' : ''}
            </h2>
            <p className="text-slate-600 dark:text-slate-400">
              You're all set!
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Content - Course Summary */}
            <div className="lg:col-span-2 space-y-6">
              {/* Registered Courses Card */}
              <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-xl overflow-hidden animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-900">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    Registered Courses
                  </h3>
                </div>

                <div className="p-6 space-y-4">
                  {registrationResult.courses.map((course: Course, index: number) => (
                    <div
                      key={course.id}
                      className="group relative bg-gradient-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-300 hover:shadow-lg hover:scale-[1.02]"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold">
                              {index + 1}
                            </span>
                            <h4 className="font-semibold text-slate-900 dark:text-white">
                              {course.courseName}
                            </h4>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">
                            {course.courseCode}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-500">
                            {course.description}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm font-semibold mb-2">
                            <span>{course.creditHours}</span>
                            <span className="text-xs">Credits</span>
                          </div>
                          <p className="text-lg font-bold text-slate-900 dark:text-white">
                            {(course.creditHours * pricePerCreditHour).toFixed(2)} EGP
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Section */}
                <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Total Amount</p>
                      <p className="text-xs text-slate-500 dark:text-slate-500">
                        {totalCreditHours} Credit Hours
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        {totalPrice.toFixed(2)} EGP
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Confirmation Card */}
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl p-6 shadow-2xl shadow-green-500/30 text-white animate-in fade-in slide-in-from-left-4 duration-700 delay-200">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                      Payment Confirmed
                    </h3>
                    <div className="space-y-2 text-sm text-white/90">
                      <div className="flex justify-between items-center">
                        <span>Payment Method:</span>
                        <span className="font-semibold">
                          {paymentMethod === "paymob"
                            ? "Paymob (Online Payment)"
                            : paymentMethod === "card"
                              ? "Credit/Debit Card"
                              : paymentMethod === "cash"
                                ? "Cash Payment"
                                : "Bank Transfer"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Amount Paid:</span>
                        <span className="font-semibold">{totalPrice.toFixed(2)} EGP</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Payment Status:</span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm font-bold">
                          <CheckCircle className="h-4 w-4" />
                          PAID
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-white/20">
                        <span>Transaction Date:</span>
                        <span className="font-semibold">
                          {new Date().toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar - Actions */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-4 animate-in fade-in slide-in-from-right-4 duration-700">
                {/* Quick Actions Card */}
                <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-xl overflow-hidden">
                  <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Quick Actions
                    </h3>
                  </div>

                  <div className="p-6 space-y-3">
                    <Button
                      onClick={generatePDF}
                      className="w-full h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-blue-500/30"
                      size="lg"
                    >
                      <FileDown className="mr-2 h-5 w-5" />
                      Download Receipt
                    </Button>

                    <Button
                      onClick={() => router.push("/dashboard")}
                      className="w-full h-12 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-2xl shadow-lg transition-all duration-300 hover:scale-[1.02]"
                      size="lg"
                    >
                      <ArrowRight className="mr-2 h-5 w-5" />
                      Go to Dashboard
                    </Button>

                    <Button
                      onClick={handleStartOver}
                      variant="outline"
                      className="w-full h-12 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 rounded-2xl transition-all duration-300 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                    >
                      <Plus className="mr-2 h-5 w-5" />
                      Register More Courses
                    </Button>
                  </div>
                </div>

                {/* Info Card */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-3xl p-6 border border-blue-200/50 dark:border-blue-800/50">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                      <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900 dark:text-white mb-2">
                        What's Next?
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Go to the Registration Office and give them a copy of the receipt. You can then access your courses from the dashboard
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (step === "payment") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-[#000000] dark:to-[#0a0a0a]">
        {/* Apple-style Header */}
        <header className="bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 sticky top-0 z-50">
          <div className="container mx-auto px-6 py-6 md:py-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <CreditCard className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                    Payment
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Choose your payment method
                  </p>
                </div>
              </div>
              <Button
                onClick={() => setStep("review")}
                variant="ghost"
                className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-full px-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-6 py-12 max-w-5xl">
          <div className="grid lg:grid-cols-5 gap-8">
            {/* Payment Methods - Apple Card Style */}
            <div className="lg:col-span-3 space-y-4">
              {/* Paymob - Featured */}
              <div
                onClick={() => setPaymentMethod("paymob")}
                className={`group relative overflow-hidden rounded-[28px] cursor-pointer transition-all duration-500 ${paymentMethod === "paymob"
                  ? "bg-gradient-to-br from-blue-500 to-blue-600 shadow-2xl shadow-blue-500/30 scale-[1.02]"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-xl"
                  }`}
              >
                <div className="p-8">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className={`h-16 w-16 rounded-2xl flex items-center justify-center ${paymentMethod === "paymob"
                        ? "bg-white/20 backdrop-blur-sm"
                        : "bg-blue-50 dark:bg-blue-950/30"
                        }`}>
                        <CreditCard className={`h-8 w-8 ${paymentMethod === "paymob" ? "text-white" : "text-blue-600 dark:text-blue-400"
                          }`} />
                      </div>
                      <div>
                        <h3 className={`text-xl font-semibold mb-1 ${paymentMethod === "paymob" ? "text-white" : "text-slate-900 dark:text-white"
                          }`}>
                          Paymob
                        </h3>
                        <p className={`text-sm ${paymentMethod === "paymob" ? "text-white/80" : "text-slate-500 dark:text-slate-400"
                          }`}>
                          Instant & Secure
                        </p>
                      </div>
                    </div>
                    {paymentMethod === "paymob" && (
                      <div className="h-8 w-8 rounded-full bg-white flex items-center justify-center">
                        <CheckCircle className="h-5 w-5 text-blue-600" />
                      </div>
                    )}
                  </div>

                  {/* Payment Methods Icons */}
                  <div className="flex items-center gap-3 mb-4">
                    {["VISA", "Mastercard", "Wallet"].map((method) => (
                      <div
                        key={method}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${paymentMethod === "paymob"
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                      >
                        {method}
                      </div>
                    ))}
                  </div>

                  {/* Expandable Details */}
                  {paymentMethod === "paymob" && (
                    <div className="mt-6 pt-6 border-t border-white/20 animate-in fade-in slide-in-from-top-2 duration-300">
                      <div className="flex items-start gap-3 text-white/90">
                        <ShieldCheck className="h-5 w-5 mt-0.5 shrink-0" />
                        <div className="text-sm leading-relaxed">
                          <p className="font-medium mb-1">Secure Payment Gateway</p>
                          <p className="text-white/70">
                            You'll be redirected to complete your payment securely. All transactions are encrypted.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Cash Payment */}
              <div
                onClick={() => setPaymentMethod("cash")}
                className={`group relative overflow-hidden rounded-[28px] cursor-pointer transition-all duration-500 ${paymentMethod === "cash"
                  ? "bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-2xl shadow-emerald-500/30 scale-[1.02]"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-xl"
                  }`}
              >
                <div className="p-6 flex items-center gap-4">
                  <div className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 ${paymentMethod === "cash"
                    ? "bg-white/20 backdrop-blur-sm"
                    : "bg-emerald-50 dark:bg-emerald-950/30"
                    }`}>
                    <Wallet className={`h-7 w-7 ${paymentMethod === "cash" ? "text-white" : "text-emerald-600 dark:text-emerald-400"
                      }`} />
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-lg font-semibold mb-0.5 ${paymentMethod === "cash" ? "text-white" : "text-slate-900 dark:text-white"
                      }`}>
                      Cash Payment
                    </h3>
                    <p className={`text-sm ${paymentMethod === "cash" ? "text-white/80" : "text-slate-500 dark:text-slate-400"
                      }`}>
                      Pay at registrar's office
                    </p>
                  </div>
                  {paymentMethod === "cash" && (
                    <div className="h-8 w-8 rounded-full bg-white flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                    </div>
                  )}
                </div>
              </div>

              {/* Bank Transfer */}
              <div
                onClick={() => setPaymentMethod("bank")}
                className={`group relative overflow-hidden rounded-[28px] cursor-pointer transition-all duration-500 ${paymentMethod === "bank"
                  ? "bg-gradient-to-br from-purple-500 to-purple-600 shadow-2xl shadow-purple-500/30 scale-[1.02]"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700 hover:shadow-xl"
                  }`}
              >
                <div className="p-6 flex items-center gap-4">
                  <div className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 ${paymentMethod === "bank"
                    ? "bg-white/20 backdrop-blur-sm"
                    : "bg-purple-50 dark:bg-purple-950/30"
                    }`}>
                    <Building className={`h-7 w-7 ${paymentMethod === "bank" ? "text-white" : "text-purple-600 dark:text-purple-400"
                      }`} />
                  </div>
                  <div className="flex-1">
                    <h3 className={`text-lg font-semibold mb-0.5 ${paymentMethod === "bank" ? "text-white" : "text-slate-900 dark:text-white"
                      }`}>
                      Bank Transfer
                    </h3>
                    <p className={`text-sm ${paymentMethod === "bank" ? "text-white/80" : "text-slate-500 dark:text-slate-400"
                      }`}>
                      Direct bank transfer
                    </p>
                  </div>
                  {paymentMethod === "bank" && (
                    <div className="h-8 w-8 rounded-full bg-white flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-purple-600" />
                    </div>
                  )}
                </div>
              </div>

              {/* Security Badge */}
              <div className="flex items-center justify-center gap-2 text-slate-400 dark:text-slate-500 text-sm pt-4">
                <Lock className="h-4 w-4" />
                <span>Secured with end-to-end encryption</span>
              </div>
            </div>

            {/* Order Summary - Apple Style */}
            <div className="lg:col-span-2">
              <div className="sticky top-24">
                <div className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl">
                  <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      Summary
                    </h3>
                  </div>

                  <div className="p-6 space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Courses</span>
                      <span className="font-medium text-slate-900 dark:text-white">{selectedCourses.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Credits</span>
                      <span className="font-medium text-slate-900 dark:text-white">{totalCreditHours}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">Per Credit</span>
                      <span className="font-medium text-slate-900 dark:text-white">{pricePerCreditHour.toFixed(2)} EGP</span>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex justify-between items-baseline">
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Total</span>
                        <div className="text-right">
                          <div className="text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                            {totalPrice.toFixed(2)}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">EGP</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <Button
                      onClick={handlePayment}
                      disabled={isProcessingPayment}
                      className={`w-full h-14 rounded-[14px] text-base font-medium transition-all duration-300 ${paymentMethod === "paymob"
                        ? "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/25"
                        : paymentMethod === "cash"
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/25"
                          : paymentMethod === "bank"
                            ? "bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/25"
                            : "bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900"
                        }`}
                    >
                      {isProcessingPayment ? (
                        <div className="flex items-center justify-center gap-3">
                          <div className="animate-spin rounded-full h-5 w-5 border-2 border-white/30 border-t-white" />
                          <span>Processing...</span>
                        </div>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          {paymentMethod === "paymob" ? "Pay with Paymob" : "Confirm Payment"}
                          <ArrowRight className="h-5 w-5" />
                        </span>
                      )}
                    </Button>

                    <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-4">
                      By continuing, you agree to our Terms
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }
  if (step === "review") {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-[#0a0a0a]">
        {/* Simple Clean Header */}
        <header className="bg-white dark:bg-[#1a1a1a] border-b border-gray-200 dark:border-gray-800">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#4285f4] flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                    Review Courses
                  </h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Choose your payment method
                  </p>
                </div>
              </div>
              <Button
                onClick={() => setStep("browse")}
                variant="ghost"
                className="text-[#4285f4] hover:text-[#3367d6] hover:bg-blue-50 dark:hover:bg-blue-950/20 font-medium transition-colors duration-200"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-6 py-8 max-w-6xl">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Left Column - Course Cards */}
            <div className="lg:col-span-2 space-y-4">
              {selectedCourses.map((course, index) => (
                <div
                  key={course.id}
                  className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md hover:border-gray-300 dark:hover:border-gray-700 transition-all duration-200 opacity-0 animate-fade-in"
                  style={{
                    animationDelay: `${index * 80}ms`,
                    animationFillMode: 'forwards'
                  }}
                >
                  <div className="flex gap-4">
                    {/* Course Number */}
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          {index + 1}
                        </span>
                      </div>
                      <div className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/30 text-[#4285f4] text-xs font-medium">
                        {course.courseCode}
                      </div>
                    </div>

                    {/* Course Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">
                        {course.courseName}
                      </h3>
                      <div className="flex flex-wrap gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {course.creditHours} Credits
                        </span>
                        <span>•</span>
                        <span className="capitalize">{course.semester}</span>
                      </div>
                      {course.prerequisites?.length > 0 && (
                        <div className="mt-2 flex items-center gap-2 text-xs">
                          <span className="text-gray-500 dark:text-gray-400">Prerequisites:</span>
                          <div className="flex gap-1.5 flex-wrap">
                            {course.prerequisites.map((prereq: any) => (
                              <span
                                key={prereq.id}
                                className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                              >
                                {prereq.courseCode}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Price & Remove */}
                    <div className="flex flex-col items-end justify-between shrink-0">
                      <div className="text-right">
                        <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                          {(course.creditHours * pricePerCreditHour).toFixed(0)} EGP
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleCourseSelection(course)}
                        className="text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 text-sm transition-colors duration-200"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Column - Summary Card */}
            <div className="lg:col-span-1">
              <div className="sticky top-6 opacity-0 animate-fade-in" style={{ animationDelay: '200ms', animationFillMode: 'forwards' }}>
                <div className="bg-white dark:bg-[#1a1a1a] rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                  {/* Summary Header */}
                  <div className="p-5 border-b border-gray-200 dark:border-gray-800">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      Summary
                    </h3>
                  </div>

                  {/* Summary Details */}
                  <div className="p-5 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Courses</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {selectedCourses.length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Credits</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {totalCreditHours}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Per Credit</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {pricePerCreditHour.toFixed(2)} EGP
                      </span>
                    </div>

                    <div className="pt-3 border-t border-gray-200 dark:border-gray-800">
                      <div className="flex justify-between items-baseline">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Total</span>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {totalPrice.toFixed(2)}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">EGP</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Payment Button */}
                  <div className="p-5 border-t border-gray-200 dark:border-gray-800">
                    <Button
                      onClick={handleConfirmRegistration}
                      className="w-full h-11 bg-[#4285f4] hover:bg-[#3367d6] text-white rounded-xl font-medium shadow-sm transition-all duration-200 hover:shadow-md"
                    >
                      Confirm & Pay
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-3">
                      By continuing, you agree to our Terms
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.4s ease-out;
        }
      `}</style>
      </div>
    );
  } return (
    <div className="min-h-screen bg-background pb-24">
      {/* Modern Premium Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-primary/80 text-primary-foreground shadow-2xl shadow-primary/20">
        {/* Abstract Pattern Background */}
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="white" />
          </svg>
        </div>
        <div className="absolute top-0 right-0 -mt-20 -mr-20 h-96 w-96 rounded-full bg-white/10 blur-3xl"></div>

        <div className="container mx-auto px-4 py-8 md:py-12 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm ring-1 ring-white/30 shadow-lg">
                <BookOpen className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                  Course Registration
                </h1>
                <p className="text-primary-foreground/80 text-sm md:text-base mt-1">
                  {currentSemester.charAt(0).toUpperCase() + currentSemester.slice(1)} Semester {currentYear}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => router.push("/dashboard")}
              className="shadow-lg hover:shadow-xl transition-shadow hidden md:flex"
            >
              Back to Dashboard
            </Button>
          </div>
          <ChatWidget />
        </div>
      </div>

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

        {/* Search and Filters */}
        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50 mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search by course name or code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12 bg-muted/50 border-border/60 rounded-full"
                />
              </div>
              <Select value={semesterFilter} onValueChange={setSemesterFilter}>
                <SelectTrigger className="w-full md:w-64 h-12 rounded-full bg-muted/50 border-border/60">
                  <SelectValue placeholder="Filter by semester" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Semesters</SelectItem>
                  <SelectItem value="winter">Winter</SelectItem>
                  <SelectItem value="summer">Summer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Courses Tabs - Year 1 to 4 */}
        <Tabs defaultValue="year-1" className="w-full space-y-8">
          {/* Tabs Navigation (Centered) */}
          <div className="flex justify-center mb-8">
            <TabsList className="grid w-full max-w-2xl grid-cols-4 h-14 p-1 bg-muted/50 backdrop-blur-sm rounded-2xl border border-border/50 shadow-sm">
              {[1, 2, 3, 4].map((year) => (
                <TabsTrigger
                  key={year}
                  value={`year-${year}`}
                  className="rounded-xl text-base font-medium data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-md transition-all duration-300"
                >
                  Year {year}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Tabs Content for each Year */}
          {[1, 2, 3, 4].map((year) => {
            // Filter courses by year based on course code prefix
            const yearCourses = filteredCourses.filter((course: Course) => {
              const prefix = course.courseCode.substring(0, 2).toUpperCase();
              const yearMap: { [key: string]: number } = {
                'CS': 1,
                'CT': 2,
                'CD': 3,
                'CF': 4
              };
              return yearMap[prefix] === year;
            });

            // Group courses by semester
            const winterCourses = yearCourses.filter((c: Course) => c.semester === 'winter');
            const summerCourses = yearCourses.filter((c: Course) => c.semester === 'summer');

            return (
              <TabsContent
                key={year}
                value={`year-${year}`}
                className="space-y-8 animate-in fade-in-50 slide-in-from-bottom-4 duration-500"
              >
                {/* Year Header */}
                <div className="flex items-center gap-3 pb-4 border-b border-border/40">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
                    <span className="text-lg font-bold">{year}</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-foreground">Year {year} Courses</h3>
                    <p className="text-muted-foreground text-sm">Browse available courses for Year {year}</p>
                  </div>
                  <Badge variant="secondary" className="ml-auto text-sm px-3 py-1">
                    {yearCourses.length} Total Courses
                  </Badge>
                </div>

                {/* Winter Semester Section */}
                {winterCourses.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                        <span className="text-sm font-bold text-blue-600 dark:text-blue-400">❄️</span>
                      </div>
                      <h4 className="text-xl font-semibold text-foreground">Winter Semester</h4>
                      <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-0">
                        {winterCourses.length} Courses
                      </Badge>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {winterCourses.map((course: Course) => {
                        const isRegistered = registeredCourseIds.includes(course.id);
                        const isSelected = selectedCourses.some((c) => c.id === course.id);

                        return (
                          <Card
                            key={course.id}
                            className={`group relative overflow-hidden bg-white dark:bg-zinc-900 transition-all duration-700 ease-out hover:-translate-y-2 rounded-[28px] border flex flex-col h-full ${isSelected
                              ? "shadow-[0_12px_40px_rgba(0,0,0,0.18),0_4px_12px_rgba(0,0,0,0.08)] ring-[3px] ring-blue-500/60 scale-[0.98] border-blue-200 dark:border-blue-800"
                              : "shadow-[0_4px_16px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.16),0_8px_16px_rgba(0,0,0,0.08)] border-zinc-200/60 dark:border-zinc-800/60 hover:border-zinc-300 dark:hover:border-zinc-700"
                              }`}
                          >
                            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/[0.02] dark:to-white/[0.02] pointer-events-none" />

                            {isSelected && (
                              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 rounded-t-[28px]" />
                            )}

                            <CardHeader className="pb-4 pt-7 px-7 relative">
                              <div className="flex items-start justify-between mb-3">
                                <Badge
                                  variant="secondary"
                                  className="font-medium text-[11px] px-2.5 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-0 rounded-full tracking-wide uppercase"
                                >
                                  {course.courseCode}
                                </Badge>
                                <Badge
                                  className="text-[11px] font-medium px-2.5 py-1 border-0 rounded-full uppercase tracking-wide bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                                >
                                  Winter
                                </Badge>
                              </div>

                              <CardTitle className="text-[22px] font-semibold leading-tight text-zinc-900 dark:text-white tracking-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-500">
                                {course.courseName}
                              </CardTitle>
                            </CardHeader>

                            <CardContent className="px-7 pb-7 space-y-5 relative flex-1 flex flex-col">
                              <p className="text-[15px] text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed h-[45px] font-normal">
                                {course.description}
                              </p>

                              <div className="flex items-center justify-between py-4 px-5 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-blue-500/10 dark:bg-blue-500/20 flex items-center justify-center">
                                    <BookOpen className="h-[18px] w-[18px] text-blue-600 dark:text-blue-400" />
                                  </div>
                                  <span className="text-[15px] font-medium text-zinc-700 dark:text-zinc-300">
                                    {course.creditHours} {course.creditHours === 1 ? 'Credit' : 'Credits'}
                                  </span>
                                </div>
                                <div className="flex items-baseline gap-1">
                                  <span className="text-[28px] font-semibold text-zinc-900 dark:text-white tracking-tight">
                                    {(course.creditHours * pricePerCreditHour).toFixed(0)}
                                  </span>
                                  <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">EGP</span>
                                </div>
                              </div>

                              <div className="min-h-[60px]">
                                {course.prerequisites?.length > 0 && (
                                  <div className="space-y-2.5">
                                    <p className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400 tracking-wide">
                                      Prerequisites
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {course.prerequisites.map((prereq: any) => (
                                        <Badge
                                          key={prereq.id}
                                          className="text-[11px] px-2.5 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-0 rounded-full font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                        >
                                          {prereq.courseCode}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="pt-3 mt-auto">
                                {isRegistered ? (
                                  <Button
                                    disabled
                                    className="w-full h-[52px] text-[17px] font-medium bg-green-500 hover:bg-green-500 text-white rounded-[14px] shadow-sm border-0 cursor-not-allowed opacity-60"
                                  >
                                    <CheckCircle className="h-5 w-5 mr-2" />
                                    Registered
                                  </Button>
                                ) : !isRegistrationEnabled ? (
                                  <Button
                                    disabled
                                    className="w-full h-[52px] text-[17px] font-medium bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 rounded-[14px] border-0 cursor-not-allowed"
                                  >
                                    <Lock className="h-5 w-5 mr-2" />
                                    Registration Disabled
                                  </Button>
                                ) : (
                                  <Button
                                    onClick={() => toggleCourseSelection(course)}
                                    className={`w-full h-[52px] text-[17px] font-medium rounded-[14px] transition-all duration-300 border-0 relative overflow-hidden group/btn ${isSelected
                                      ? "bg-red-500 hover:bg-red-600 text-white shadow-[0_4px_14px_rgba(239,68,68,0.4)]"
                                      : "bg-blue-500 hover:bg-blue-600 text-white shadow-[0_4px_14px_rgba(59,130,246,0.4)] hover:shadow-[0_6px_20px_rgba(59,130,246,0.5)]"
                                      }`}
                                  >
                                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-out" />

                                    <span className="relative flex items-center justify-center gap-2">
                                      {isSelected ? (
                                        <>
                                          <Minus className="h-5 w-5" strokeWidth={2.5} />
                                          <span>Remove</span>
                                        </>
                                      ) : (
                                        <>
                                          <Plus className="h-5 w-5" strokeWidth={2.5} />
                                          <span>Add Course</span>
                                        </>
                                      )}
                                    </span>
                                  </Button>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Summer Semester Section */}
                {summerCourses.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                        <span className="text-sm font-bold text-orange-600 dark:text-orange-400">☀️</span>
                      </div>
                      <h4 className="text-xl font-semibold text-foreground">Summer Semester</h4>
                      <Badge className="bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 border-0">
                        {summerCourses.length} Courses
                      </Badge>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {summerCourses.map((course: Course) => {
                        const isRegistered = registeredCourseIds.includes(course.id);
                        const isSelected = selectedCourses.some((c) => c.id === course.id);

                        return (
                          <Card
                            key={course.id}
                            className={`group relative overflow-hidden bg-white dark:bg-zinc-900 transition-all duration-700 ease-out hover:-translate-y-2 rounded-[28px] border flex flex-col h-full ${isSelected
                              ? "shadow-[0_12px_40px_rgba(0,0,0,0.18),0_4px_12px_rgba(0,0,0,0.08)] ring-[3px] ring-orange-500/60 scale-[0.98] border-orange-200 dark:border-orange-800"
                              : "shadow-[0_4px_16px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.16),0_8px_16px_rgba(0,0,0,0.08)] border-zinc-200/60 dark:border-zinc-800/60 hover:border-zinc-300 dark:hover:border-zinc-700"
                              }`}
                          >
                            {/* Subtle gradient overlay - Apple style */}
                            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/[0.02] dark:to-white/[0.02] pointer-events-none" />

                            {/* Selection indicator - Minimal orange accent */}
                            {isSelected && (
                              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 rounded-t-[28px]" />
                            )}

                            <CardHeader className="pb-4 pt-7 px-7 relative">
                              <div className="flex items-start justify-between mb-3">
                                <Badge
                                  variant="secondary"
                                  className="font-medium text-[11px] px-2.5 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-0 rounded-full tracking-wide uppercase"
                                >
                                  {course.courseCode}
                                </Badge>
                                <Badge
                                  className="text-[11px] font-medium px-2.5 py-1 border-0 rounded-full uppercase tracking-wide bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400"
                                >
                                  Summer
                                </Badge>
                              </div>

                              <CardTitle className="text-[22px] font-semibold leading-tight text-zinc-900 dark:text-white tracking-tight group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-500">
                                {course.courseName}
                              </CardTitle>
                            </CardHeader>

                            <CardContent className="px-7 pb-7 space-y-5 relative flex-1 flex flex-col">
                              {/* Description with Apple's SF Pro font feel */}
                              <p className="text-[15px] text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed h-[45px] font-normal">
                                {course.description}
                              </p>

                              {/* Price section - Clean Apple style */}
                              <div className="flex items-center justify-between py-4 px-5 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-orange-500/10 dark:bg-orange-500/20 flex items-center justify-center">
                                    <BookOpen className="h-[18px] w-[18px] text-orange-600 dark:text-orange-400" />
                                  </div>
                                  <span className="text-[15px] font-medium text-zinc-700 dark:text-zinc-300">
                                    {course.creditHours} {course.creditHours === 1 ? 'Credit' : 'Credits'}
                                  </span>
                                </div>
                                <div className="flex items-baseline gap-1">
                                  <span className="text-[28px] font-semibold text-zinc-900 dark:text-white tracking-tight">
                                    {(course.creditHours * pricePerCreditHour).toFixed(0)}
                                  </span>
                                  <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">EGP</span>
                                </div>
                              </div>

                              {/* Prerequisites - Fixed height container */}
                              <div className="min-h-[60px]">
                                {course.prerequisites?.length > 0 && (
                                  <div className="space-y-2.5">
                                    <p className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400 tracking-wide">
                                      Prerequisites
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {course.prerequisites.map((prereq: any) => (
                                        <Badge
                                          key={prereq.id}
                                          className="text-[11px] px-2.5 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-0 rounded-full font-medium hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                        >
                                          {prereq.courseCode}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Apple-style button - pushed to bottom */}
                              <div className="pt-3 mt-auto">
                                {isRegistered ? (
                                  <Button
                                    disabled
                                    className="w-full h-[52px] text-[17px] font-medium bg-green-500 hover:bg-green-500 text-white rounded-[14px] shadow-sm border-0 cursor-not-allowed opacity-60"
                                  >
                                    <CheckCircle className="h-5 w-5 mr-2" />
                                    Registered
                                  </Button>
                                ) : !isRegistrationEnabled ? (
                                  <Button
                                    disabled
                                    className="w-full h-[52px] text-[17px] font-medium bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 rounded-[14px] border-0 cursor-not-allowed"
                                  >
                                    <Lock className="h-5 w-5 mr-2" />
                                    Registration Disabled
                                  </Button>
                                ) : (
                                  <Button
                                    onClick={() => toggleCourseSelection(course)}
                                    className={`w-full h-[52px] text-[17px] font-medium rounded-[14px] transition-all duration-300 border-0 relative overflow-hidden group/btn ${isSelected
                                      ? "bg-red-500 hover:bg-red-600 text-white shadow-[0_4px_14px_rgba(239,68,68,0.4)]"
                                      : "bg-orange-500 hover:bg-orange-600 text-white shadow-[0_4px_14px_rgba(249,115,22,0.4)] hover:shadow-[0_6px_20px_rgba(249,115,22,0.5)]"
                                      }`}
                                  >
                                    {/* Subtle shine effect on hover */}
                                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-out" />

                                    <span className="relative flex items-center justify-center gap-2">
                                      {isSelected ? (
                                        <>
                                          <Minus className="h-5 w-5" strokeWidth={2.5} />
                                          <span>Remove</span>
                                        </>
                                      ) : (
                                        <>
                                          <Plus className="h-5 w-5" strokeWidth={2.5} />
                                          <span>Add Course</span>
                                        </>
                                      )}
                                    </span>
                                  </Button>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Empty state for year with no courses */}
                {yearCourses.length === 0 && (
                  <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50">
                    <CardContent className="p-16 text-center">
                      <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-muted/50 mb-6">
                        <BookOpen className="h-10 w-10 text-muted-foreground/50" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">No courses available</h3>
                      <p className="text-muted-foreground max-w-sm mx-auto">
                        There are no courses available for Year {year} at this time.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            );
          })}
        </Tabs>

        {filteredCourses.length === 0 && (
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50">
            <CardContent className="p-16 text-center">
              <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-muted/50 mb-6">
                <BookOpen className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No courses found</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                No courses match your search criteria. Try adjusting your filters or search term.
              </p>
            </CardContent>
          </Card>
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