"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@apollo/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  CreditCard,
  GraduationCap,
  Calendar,
  AlertCircle,
  CheckCircle,
  FileText,
  User,
  LogOut,
  Settings,
  Bell,
  TrendingUp,
  Clock,
  DollarSign,
  ArrowRight,
  Sparkles,
  MoreHorizontal,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  GET_MY_CURRENT_SEMESTER_REGISTRATIONS_QUERY,
  GET_MY_REGISTRATIONS_QUERY,
} from "@/lib/graphql/registrations";
import { cn } from "@/lib/utils";

export function Dashboard() {
  const { user, logout, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  // Current semester/year (should match the courses page)
  const currentSemester = "winter";
  const currentYear = 2025;

  // Fetch current semester registrations
  const {
    data: registrationsData,
    loading: registrationsLoading,
    error: registrationsError,
  } = useQuery(GET_MY_CURRENT_SEMESTER_REGISTRATIONS_QUERY, {
    variables: {
      semester: currentSemester,
      year: currentYear,
    },
    skip: !isAuthenticated || authLoading || user?.role === "admin",
  });

  const {
    data: allRegistrationsData,
    loading: allRegistrationsLoading,
  } = useQuery(GET_MY_REGISTRATIONS_QUERY, {
    skip: !isAuthenticated || authLoading || user?.role === "admin",
  });

  // Helper to format time ago
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  // Redirect if not authenticated or if admin user
  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push("/login");
      } else if (user?.role === "admin") {
        router.push("/admin/panel");
      } else {
        setIsLoading(false);
      }
    }
  }, [authLoading, isAuthenticated, user, router]);

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Calculate stats from real data
  const registrations =
    registrationsData?.getMyCurrentSemesterRegistrations || [];
  const activeRegistrations = registrations.filter(
    (reg: any) => !reg.isDropped
  );
  const enrolledCoursesCount = activeRegistrations.length;
  const totalCreditHours = activeRegistrations.reduce(
    (sum: number, reg: any) => sum + reg.course.creditHours,
    0
  );

  // --- Academic Progress Calculation ---
  const allRegistrations = allRegistrationsData?.getMyRegistrations || [];

  // Mock Degree Requirements
  const DEGREE_REQUIREMENTS = {
    totalCredits: 144,
    coreCredits: 124,
    electiveCredits: 20,
  };

  // Mock Core Course Codes (Simulating a real check)
  const CORE_COURSE_CODES = ["CS101", "CS102", "MATH101", "ENG101", "PHYS101", "CS201", "MATH201"];

  // Calculate Earned Credits
  const completedRegistrations = allRegistrations.filter(
    (reg: any) => reg.isCompleted || (reg.grade && reg.grade !== "F")
  );

  const totalEarnedCredits = completedRegistrations.reduce(
    (sum: number, reg: any) => sum + reg.course.creditHours,
    0
  );

  const coreEarnedCredits = completedRegistrations.reduce((sum: number, reg: any) => {
    if (CORE_COURSE_CODES.some(code => reg.course.courseCode.startsWith(code) || reg.course.courseCode === code)) {
      return sum + reg.course.creditHours;
    }
    return sum;
  }, 0);

  const electiveEarnedCredits = totalEarnedCredits - coreEarnedCredits;

  // Calculate Percentages
  const totalProgress = Math.min(100, Math.round((totalEarnedCredits / DEGREE_REQUIREMENTS.totalCredits) * 100));
  const coreProgress = Math.min(100, Math.round((coreEarnedCredits / DEGREE_REQUIREMENTS.coreCredits) * 100));
  const electiveProgress = Math.min(100, Math.round((electiveEarnedCredits / DEGREE_REQUIREMENTS.electiveCredits) * 100));

  // --- Recent Activity Derivation ---
  const recentActivities = allRegistrations.flatMap((reg: any) => {
    const activities = [];

    // 1. Enrollment Activity
    activities.push({
      id: `enroll-${reg.id}`,
      title: "Registration Confirmed",
      description: `Successfully enrolled in ${reg.course.courseCode}`,
      time: reg.createdAt,
      icon: CheckCircle,
      iconColor: "text-emerald-500 bg-background",
      timestamp: new Date(reg.createdAt).getTime()
    });

    // 2. Grade Posted Activity (if grade exists)
    if (reg.grade) {
      activities.push({
        id: `grade-${reg.id}`,
        title: "Grade Posted",
        description: `${reg.course.courseCode}: ${reg.grade}`,
        time: reg.updatedAt, // Using updatedAt as proxy for grade time
        icon: FileText,
        iconColor: "text-blue-500 bg-background",
        timestamp: new Date(reg.updatedAt).getTime()
      });
    }

    // 3. Dropped Activity (if dropped)
    if (reg.isDropped) {
      activities.push({
        id: `drop-${reg.id}`,
        title: "Course Dropped",
        description: `Dropped ${reg.course.courseCode}`,
        time: reg.updatedAt,
        icon: AlertCircle,
        iconColor: "text-amber-500 bg-background",
        timestamp: new Date(reg.updatedAt).getTime()
      });
    }

    return activities;
  })
    .sort((a: any, b: any) => b.timestamp - a.timestamp)
    .slice(0, 5); // Get top 5 recent activities


  if (isLoading || registrationsLoading) {
    return <DashboardSkeleton />;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Welcome Section with User Info */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary/90 to-primary/80 text-primary-foreground shadow-2xl shadow-primary/20 ring-1 ring-white/10">
        {/* Abstract Pattern Background */}
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="white" />
          </svg>
        </div>
        <div className="absolute top-0 right-0 -mt-20 -mr-20 h-96 w-96 rounded-full bg-white/10 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 h-80 w-80 rounded-full bg-white/10 blur-3xl"></div>

        <div className="relative p-8 md:p-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-primary-foreground/90 text-sm font-medium bg-white/10 w-fit px-3 py-1 rounded-full backdrop-blur-sm border border-white/10">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span>
                </span>
                Active Student • ID: {user.studentId}
              </div>
              <div>
                <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">
                  Welcome back, {user.firstName}
                </h2>
                <p className="text-primary-foreground/80 text-lg md:text-xl max-w-2xl font-light leading-relaxed">
                  {currentSemester.charAt(0).toUpperCase() + currentSemester.slice(1)} Semester {currentYear} is in progress.
                  You're currently enrolled in <span className="font-semibold text-white">{enrolledCoursesCount} courses</span> with a total of <span className="font-semibold text-white">{totalCreditHours} credit hours</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 min-w-[200px]">
              <Button
                variant="secondary"
                size="lg"
                className="shadow-lg shadow-black/5 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 font-medium"
                onClick={() => router.push("/courses")}
              >
                <BookOpen className="h-4 w-4 mr-2" />
                Browse Courses
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="bg-white/10 border-white/20 text-primary-foreground hover:bg-white/20 hover:text-white shadow-lg shadow-black/5 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 font-medium backdrop-blur-sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Current GPA"
          value={user?.currentGPA?.toFixed(2) || "0.00"}
          icon={TrendingUp}
          trend={user?.currentGPA ? (user.currentGPA >= 3.0 ? "Good Standing" : "Needs Attention") : "No Data"}
          trendColor={user?.currentGPA && user.currentGPA >= 3.0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}
          color="bg-blue-500/10 text-blue-600 dark:text-blue-400"
          delay={100}
        />
        <StatsCard
          title="Enrolled Courses"
          value={enrolledCoursesCount}
          icon={BookOpen}
          trend={`${currentSemester.charAt(0).toUpperCase() + currentSemester.slice(1)} ${currentYear}`}
          trendColor="text-muted-foreground"
          color="bg-violet-500/10 text-violet-600 dark:text-violet-400"
          delay={200}
        />
        <StatsCard
          title="Credit Hours"
          value={totalCreditHours}
          icon={Calendar}
          trend="Current Semester"
          trendColor="text-muted-foreground"
          color="bg-amber-500/10 text-amber-600 dark:text-amber-400"
          delay={300}
        />
        <StatsCard
          title="Account Balance"
          value="$0.00"
          icon={DollarSign}
          trend="All payments current"
          trendColor="text-emerald-600 dark:text-emerald-400"
          color="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          delay={400}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">

        {/* Left Column (8/12 width) */}
        <div className="xl:col-span-8 space-y-8">

          {/* Current Registrations */}
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50 overflow-hidden">
            <CardHeader className="border-b border-border/50 bg-muted/20 px-6 py-5">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2.5">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <BookOpen className="h-5 w-5 text-primary" />
                    </div>
                    Current Registrations
                  </CardTitle>
                </div>
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary hover:bg-primary/5" onClick={() => router.push("/courses")}>
                  View All <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {registrationsError && (
                <div className="p-12 text-center">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 mb-4">
                    <AlertCircle className="h-6 w-6 text-destructive" />
                  </div>
                  <h3 className="text-lg font-medium text-destructive mb-1">Error Loading Courses</h3>
                  <p className="text-muted-foreground">We couldn't load your registrations at this time.</p>
                </div>
              )}

              {!registrationsError && activeRegistrations.length === 0 && (
                <div className="p-16 text-center">
                  <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/50 mb-6">
                    <BookOpen className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No courses registered</h3>
                  <p className="text-muted-foreground mb-8 max-w-sm mx-auto leading-relaxed">
                    You haven't registered for any courses for the {currentSemester} semester yet.
                  </p>
                  <Button onClick={() => router.push("/courses")} className="rounded-full px-8">
                    Browse Course Catalog
                  </Button>
                </div>
              )}

              {!registrationsError && activeRegistrations.length > 0 && (
                <div className="divide-y divide-border/50">
                  {activeRegistrations.map((registration: any, index: number) => (
                    <div
                      key={registration.id}
                      className="p-5 sm:p-6 hover:bg-muted/40 transition-all duration-200 group relative"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="font-mono text-xs font-medium bg-background/50 border-border/60">
                              {registration.course.courseCode}
                            </Badge>
                            <h4 className="font-semibold text-foreground text-lg group-hover:text-primary transition-colors">
                              {registration.course.courseName}
                            </h4>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-1 pl-1">
                            {registration.course.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3 pl-1">
                            <span className="flex items-center gap-1.5 bg-muted/30 px-2 py-1 rounded-md">
                              <CreditCard className="h-3.5 w-3.5" />
                              {registration.course.creditHours} Credits
                            </span>
                            <span className="flex items-center gap-1.5 bg-muted/30 px-2 py-1 rounded-md">
                              {registration.paymentStatus === "paid" ? (
                                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                                  <CheckCircle className="h-3.5 w-3.5" /> Paid
                                </span>
                              ) : (
                                <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1.5 font-medium">
                                  <Clock className="h-3.5 w-3.5" /> Pending
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 self-start sm:self-center">
                          {registration.grade ? (
                            <div className="flex flex-col items-center bg-muted/30 px-4 py-2 rounded-lg border border-border/50">
                              <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Grade</span>
                              <span className="text-2xl font-bold text-primary">{registration.grade}</span>
                            </div>
                          ) : (
                            <Badge variant={registration.isCompleted ? "secondary" : "outline"} className="px-4 py-1.5 text-xs font-medium rounded-full">
                              {registration.isCompleted ? "Completed" : "In Progress"}
                            </Badge>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Academic Progress */}
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50">
            <CardHeader className="px-6 py-5">
              <CardTitle className="flex items-center gap-2.5 text-xl">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <GraduationCap className="h-5 w-5 text-primary" />
                </div>
                Academic Progress
              </CardTitle>
              <CardDescription className="pl-12">Degree Requirements Status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8 px-8 pb-8">
              {allRegistrationsLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Core Requirements</span>
                      <span className="text-muted-foreground font-mono">{coreEarnedCredits}/{DEGREE_REQUIREMENTS.coreCredits} Credits</span>
                    </div>
                    <div className="h-2.5 w-full bg-muted/50 rounded-full overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full shadow-lg shadow-primary/20 transition-all duration-1000 ease-out"
                        style={{ width: `${coreProgress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Electives</span>
                      <span className="text-muted-foreground font-mono">{electiveEarnedCredits}/{DEGREE_REQUIREMENTS.electiveCredits} Credits</span>
                    </div>
                    <div className="h-2.5 w-full bg-muted/50 rounded-full overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-violet-400 rounded-full shadow-lg shadow-violet-500/20 transition-all duration-1000 ease-out"
                        style={{ width: `${electiveProgress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Capstone Project</span>
                      <span className="text-muted-foreground">Not Started</span>
                    </div>
                    <div className="h-2.5 w-full bg-muted/50 rounded-full overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
                      <div className="h-full bg-muted-foreground/30 rounded-full w-[0%]"></div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-border/50 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Total Progress</span>
                      <span className="text-3xl font-bold text-foreground mt-1">{totalProgress}%</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-medium text-foreground">{totalEarnedCredits}/{DEGREE_REQUIREMENTS.totalCredits}</span>
                      <span className="text-xs text-muted-foreground block mt-1">Credits Earned</span>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (4/12 width) */}
        <div className="xl:col-span-4 space-y-8">

          {/* Facebook Feed Card */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-xl overflow-hidden">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-blue-600 to-blue-700">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <div className="p-2 bg-white/20 rounded-xl">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                  >
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </div>
                اخر الاخبار !
              </h3>
            </div>

            <div className="p-0 w-full relative flex justify-center bg-white dark:bg-slate-900">
              <iframe
                src="https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2FMam.official9&tabs=timeline&width=500&height=500&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true&appId"
                width="900"
                height="500"
                style={{ border: "none", overflow: "hidden" }}
                scrolling="yes"
                frameBorder="0"
                allowFullScreen={true}
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                className="max-w-full"
              ></iframe>
            </div>
          </div>

          {/* Important Notices */}
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50">
            <CardHeader className="px-6 py-5">
              <CardTitle className="flex items-center gap-2.5 text-lg">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-primary" />
                </div>
                Notices
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-4 pt-0">
              {[
                { courseCode: "Role:1", text: "Success is not final; failure is not fatal. It is the courage to continue that counts.", type: "info" },
                { courseCode: "Role:2", text: "Dream big. Work hard. Stay humble.", type: "default" },
                { courseCode: "Role:3", text: "English Believe you can, and you're halfway there.", type: "warning" }
              ].map((notice, index) => (
                <NoticeCard
                  key={index}
                  title={notice.courseCode}
                  message={notice.text}
                  type={notice.type}
                />
              ))}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50">
            <CardHeader className="px-6 py-5">
              <CardTitle className="flex items-center gap-2.5 text-lg">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-2">
              <div className="relative pl-6 border-l-2 border-border/60 space-y-8 ml-2">
                {recentActivities.length > 0 ? (
                  recentActivities.map((activity: any) => (
                    <ActivityItem
                      key={activity.id}
                      title={activity.title}
                      description={activity.description}
                      time={formatTimeAgo(activity.time)}
                      icon={activity.icon}
                      iconColor={activity.iconColor}
                    />
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground py-4">
                    No recent activity to show.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Helper Components

function StatsCard({ title, value, icon: Icon, trend, trendColor, color, delay }: any) {
  return (
    <Card
      className={cn(
        "border-none shadow-lg shadow-black/5 hover:shadow-xl hover:-translate-y-1 transition-all duration-500 bg-card/50 backdrop-blur-sm ring-1 ring-border/50",
        "animate-in fade-in slide-in-from-bottom-4 fill-mode-backwards"
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className={cn("p-3 rounded-xl", color)}>
            <Icon className="h-6 w-6" />
          </div>
          {/* <Badge variant="outline" className={cn("font-normal text-[10px]", trendColor)}>
            {trend}
          </Badge> */}
        </div>
        <div>
          <h3 className="text-3xl font-bold tracking-tight text-foreground mb-1">{value}</h3>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
        </div>
        <div className="mt-4 pt-4 border-t border-border/50 flex items-center text-xs">
          <span className={cn("font-medium flex items-center gap-1", trendColor)}>
            {trend === "Good Standing" || trend === "All payments current" ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
            {trend}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickActionButton({ icon: Icon, label, onClick }: any) {
  return (
    <Button
      variant="outline"
      className="h-auto py-4 flex flex-col gap-3 hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all duration-300 border-border/60"
      onClick={onClick}
    >
      <Icon className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
      <span className="text-xs font-medium">{label}</span>
    </Button>
  );
}

function NoticeCard({ title, message, type }: any) {
  const styles = {
    info: "bg-blue-50/50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/50 text-blue-700 dark:text-blue-300",
    warning: "bg-amber-50/50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/50 text-amber-700 dark:text-amber-300",
    default: "bg-muted/30 border-border/50 text-foreground",
  };

  const activeStyle = styles[type as keyof typeof styles] || styles.default;

  return (
    <div className={cn("p-4 rounded-xl border transition-all hover:shadow-sm", activeStyle)}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5">
          {type === 'info' && <div className="h-2 w-2 rounded-full bg-blue-500" />}
          {type === 'warning' && <div className="h-2 w-2 rounded-full bg-amber-500" />}
          {type === 'default' && <div className="h-2 w-2 rounded-full bg-slate-400" />}
        </div>
        <div>
          <p className="font-semibold text-sm mb-1">{title}</p>
          <p className="opacity-90 text-xs leading-relaxed">{message}</p>
        </div>
      </div>
    </div>
  );
}

function ActivityItem({ title, description, time, icon: Icon, iconColor }: any) {
  return (
    <div className="relative group">
      <div className={cn("absolute -left-[33px] top-0 h-4 w-4 rounded-full border-2 border-border flex items-center justify-center z-10 transition-colors group-hover:border-primary", iconColor)}>
        <div className="h-1.5 w-1.5 rounded-full bg-current" />
      </div>
      <div className="space-y-1.5 -mt-1">
        <p className="text-sm font-medium leading-none group-hover:text-primary transition-colors">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
        <p className="text-[10px] text-muted-foreground/70 font-mono">{time}</p>
      </div>
    </div>
  );
}

// Skeleton component for loading state
function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      {/* Welcome Section Skeleton */}
      <Skeleton className="h-64 w-full rounded-3xl" />

      {/* Stats Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-2xl" />
        ))}
      </div>

      {/* Main Content Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-8 space-y-8">
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
        <div className="xl:col-span-4 space-y-8">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
