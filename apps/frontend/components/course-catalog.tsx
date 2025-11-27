"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  BookOpen,
  Search,
  Filter,
  Clock,
  Users,
  MapPin,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Calendar,
  Sun
} from "lucide-react"
import { cn } from "@/lib/utils"

// Extended course data with semester information
const courses = [
  {
    id: "CS101",
    name: "Introduction to Programming",
    department: "Computer Science",
    credits: 3,
    instructor: "Dr. Sarah Johnson",
    schedule: "MWF 09:00-10:00",
    location: "CS Building 101",
    capacity: 40,
    enrolled: 35,
    prerequisites: [],
    description: "Fundamentals of programming using Python. Learn variables, loops, functions, and basic algorithms.",
    tuition: 900,
    available: true,
    semester: "Fall",
    year: 1,
  },
  {
    id: "MATH101",
    name: "Calculus I",
    department: "Mathematics",
    credits: 4,
    instructor: "Prof. Michael Chen",
    schedule: "TTh 10:00-12:00",
    location: "Math Building 201",
    capacity: 35,
    enrolled: 30,
    prerequisites: [],
    description: "Limits, derivatives, and introduction to integration.",
    tuition: 1000,
    available: true,
    semester: "Fall",
    year: 1,
  },
  {
    id: "CS102",
    name: "Data Structures",
    department: "Computer Science",
    credits: 4,
    instructor: "Dr. Emily Watson",
    schedule: "MWF 11:00-12:00",
    location: "CS Building 102",
    capacity: 35,
    enrolled: 32,
    prerequisites: ["CS101"],
    description: "Arrays, linked lists, stacks, queues, trees, and graphs.",
    tuition: 1100,
    available: true,
    semester: "Spring",
    year: 1,
  },
  {
    id: "CS201",
    name: "Web Development",
    department: "Computer Science",
    credits: 3,
    instructor: "Prof. James Miller",
    schedule: "TTh 14:00-15:30",
    location: "Tech Center 105",
    capacity: 30,
    enrolled: 28,
    prerequisites: ["CS101"],
    description: "HTML, CSS, JavaScript, and modern web frameworks.",
    tuition: 900,
    available: true,
    semester: "Summer",
    year: 1,
  },
  {
    id: "CS301",
    name: "Algorithms",
    department: "Computer Science",
    credits: 4,
    instructor: "Dr. Robert Lee",
    schedule: "MWF 10:00-11:00",
    location: "CS Building 201",
    capacity: 30,
    enrolled: 27,
    prerequisites: ["CS102", "MATH101"],
    description: "Algorithm design, analysis, and complexity theory.",
    tuition: 1200,
    available: true,
    semester: "Fall",
    year: 2,
  },
  {
    id: "CS401",
    name: "Advanced Machine Learning",
    department: "Computer Science",
    credits: 4,
    instructor: "Dr. Emily Watson",
    schedule: "MWF 10:00-11:00",
    location: "Science Building 201",
    capacity: 30,
    enrolled: 25,
    prerequisites: ["CS301", "MATH250"],
    description: "Advanced topics in machine learning including deep learning, neural networks, and AI applications.",
    tuition: 1200,
    available: true,
    semester: "Fall",
    year: 3,
  },
  {
    id: "CS402",
    name: "Distributed Systems",
    department: "Computer Science",
    credits: 3,
    instructor: "Prof. James Miller",
    schedule: "TTh 14:00-15:30",
    location: "Tech Center 105",
    capacity: 25,
    enrolled: 23,
    prerequisites: ["CS305", "CS320"],
    description: "Design and implementation of distributed computing systems, fault tolerance, and scalability.",
    tuition: 900,
    available: true,
    semester: "Spring",
    year: 3,
  },
]

const studentCompletedCourses = ["CS101", "MATH101", "CS102"] // Mock completed courses

export function CourseCatalog() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedDepartment, setSelectedDepartment] = useState("all")
  const [selectedCourse, setSelectedCourse] = useState<(typeof courses)[0] | null>(null)
  const [registeredCourses, setRegisteredCourses] = useState<string[]>([])
  const [expandedYears, setExpandedYears] = useState<number[]>([1])

  const departments = ["all", ...Array.from(new Set(courses.map((course) => course.department)))]

  // Organize courses by year and semester
  const organizedCourses = {
    1: { Fall: [] as typeof courses, Spring: [] as typeof courses, Summer: [] as typeof courses },
    2: { Fall: [] as typeof courses, Spring: [] as typeof courses, Summer: [] as typeof courses },
    3: { Fall: [] as typeof courses, Spring: [] as typeof courses, Summer: [] as typeof courses },
    4: { Fall: [] as typeof courses, Spring: [] as typeof courses, Summer: [] as typeof courses },
  }

  courses.forEach((course) => {
    const year = course.year as 1 | 2 | 3 | 4
    const semester = course.semester as "Fall" | "Spring" | "Summer"
    if (organizedCourses[year] && organizedCourses[year][semester]) {
      organizedCourses[year][semester].push(course)
    }
  })

  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.id.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesDepartment = selectedDepartment === "all" || course.department === selectedDepartment
    return matchesSearch && matchesDepartment
  })

  const checkPrerequisites = (course: (typeof courses)[0]) => {
    return course.prerequisites.every((prereq) => studentCompletedCourses.includes(prereq))
  }

  const handleRegister = (courseId: string) => {
    setRegisteredCourses([...registeredCourses, courseId])
  }

  const isRegistered = (courseId: string) => registeredCourses.includes(courseId)

  const toggleYear = (year: number) => {
    setExpandedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    )
  }

  const getSemesterIcon = (semester: string) => {
    if (semester === "Summer") return Sun
    return Calendar
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary/90 to-primary/80 text-primary-foreground shadow-2xl shadow-primary/20 ring-1 ring-white/10 p-8 md:p-12">
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="white" />
          </svg>
        </div>
        <div className="absolute top-0 right-0 -mt-20 -mr-20 h-96 w-96 rounded-full bg-white/10 blur-3xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm ring-1 ring-white/30">
              <GraduationCap className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Course Catalog</h1>
              <p className="text-primary-foreground/80 text-lg mt-1">Browse and register for courses - Academic Year 2024-2025</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
              <Input
                placeholder="Search courses by name or code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-12 bg-muted/50 border-border/60 rounded-full"
              />
            </div>
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger className="w-full md:w-64 h-12 rounded-full bg-muted/50 border-border/60">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept === "all" ? "All Departments" : dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Year-based Semester Organization */}
      <div className="space-y-6">
        {[1, 2, 3, 4].map((year) => {
          const isExpanded = expandedYears.includes(year)
          const yearCourses = organizedCourses[year as 1 | 2 | 3 | 4]
          const totalCourses = [...yearCourses.Fall, ...yearCourses.Spring, ...yearCourses.Summer].length

          return (
            <Card key={year} className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm ring-1 ring-border/50 overflow-hidden">
              <CardHeader
                className="cursor-pointer hover:bg-muted/40 transition-colors p-6 border-b border-border/50"
                onClick={() => toggleYear(year)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {isExpanded ? (
                      <ChevronDown className="h-6 w-6 text-primary transition-transform" />
                    ) : (
                      <ChevronRight className="h-6 w-6 text-muted-foreground transition-transform" />
                    )}
                    <div>
                      <CardTitle className="text-2xl flex items-center gap-3">
                        Year {year}
                        <Badge variant="outline" className="font-normal">
                          {totalCourses} {totalCourses === 1 ? "Course" : "Courses"}
                        </Badge>
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Fall Semester {year * 2 - 1} • Spring Semester {year * 2} • Summer {year}
                      </p>
                    </div>
                  </div>
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="p-6 space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
                  {/* Fall Semester */}
                  {yearCourses.Fall.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <Calendar className="h-5 w-5 text-amber-500" />
                        <h3 className="text-lg font-semibold">Fall Semester {year * 2 - 1}</h3>
                        <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20">
                          {yearCourses.Fall.length} {yearCourses.Fall.length === 1 ? "Course" : "Courses"}
                        </Badge>
                      </div>
                      <div className="grid gap-4">
                        {yearCourses.Fall.filter((course) => {
                          const matchesSearch =
                            course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            course.id.toLowerCase().includes(searchTerm.toLowerCase())
                          const matchesDepartment = selectedDepartment === "all" || course.department === selectedDepartment
                          return matchesSearch && matchesDepartment
                        }).map((course) => (
                          <CourseCard
                            key={course.id}
                            course={course}
                            checkPrerequisites={checkPrerequisites}
                            isRegistered={isRegistered}
                            handleRegister={handleRegister}
                            setSelectedCourse={setSelectedCourse}
                            selectedCourse={selectedCourse}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Spring Semester */}
                  {yearCourses.Spring.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <Calendar className="h-5 w-5 text-green-500" />
                        <h3 className="text-lg font-semibold">Spring Semester {year * 2}</h3>
                        <Badge className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
                          {yearCourses.Spring.length} {yearCourses.Spring.length === 1 ? "Course" : "Courses"}
                        </Badge>
                      </div>
                      <div className="grid gap-4">
                        {yearCourses.Spring.filter((course) => {
                          const matchesSearch =
                            course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            course.id.toLowerCase().includes(searchTerm.toLowerCase())
                          const matchesDepartment = selectedDepartment === "all" || course.department === selectedDepartment
                          return matchesSearch && matchesDepartment
                        }).map((course) => (
                          <CourseCard
                            key={course.id}
                            course={course}
                            checkPrerequisites={checkPrerequisites}
                            isRegistered={isRegistered}
                            handleRegister={handleRegister}
                            setSelectedCourse={setSelectedCourse}
                            selectedCourse={selectedCourse}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Summer Semester */}
                  {yearCourses.Summer.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <Sun className="h-5 w-5 text-orange-500" />
                        <h3 className="text-lg font-semibold">Summer {year}</h3>
                        <Badge className="bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20">
                          {yearCourses.Summer.length} {yearCourses.Summer.length === 1 ? "Course" : "Courses"}
                        </Badge>
                      </div>
                      <div className="grid gap-4">
                        {yearCourses.Summer.filter((course) => {
                          const matchesSearch =
                            course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            course.id.toLowerCase().includes(searchTerm.toLowerCase())
                          const matchesDepartment = selectedDepartment === "all" || course.department === selectedDepartment
                          return matchesSearch && matchesDepartment
                        }).map((course) => (
                          <CourseCard
                            key={course.id}
                            course={course}
                            checkPrerequisites={checkPrerequisites}
                            isRegistered={isRegistered}
                            handleRegister={handleRegister}
                            setSelectedCourse={setSelectedCourse}
                            selectedCourse={selectedCourse}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>

      {/* Registration Summary */}
      {registeredCourses.length > 0 && (
        <Card className="border-none shadow-xl shadow-black/5 bg-gradient-to-br from-primary/10 to-primary/5 ring-1 ring-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-primary" />
                  Registration Summary
                </h3>
                <p className="text-muted-foreground">
                  Total Credits:{" "}
                  <span className="font-semibold text-foreground">
                    {courses
                      .filter((course) => registeredCourses.includes(course.id))
                      .reduce((sum, course) => sum + course.credits, 0)}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary">
                  £
                  {courses
                    .filter((course) => registeredCourses.includes(course.id))
                    .reduce((sum, course) => sum + course.tuition, 0)}
                </p>
                <p className="text-sm text-muted-foreground">Total Tuition</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Course Card Component
function CourseCard({
  course,
  checkPrerequisites,
  isRegistered,
  handleRegister,
  setSelectedCourse,
  selectedCourse,
}: any) {
  const hasPrerequisites = checkPrerequisites(course)
  const canRegister = course.available && hasPrerequisites && !isRegistered(course.id)

  return (
    <Card className={cn(
      "border-none shadow-md hover:shadow-xl transition-all duration-300 bg-background ring-1 ring-border/50",
      isRegistered(course.id) && "ring-2 ring-green-500/50 bg-green-50/50 dark:bg-green-950/20"
    )}>
      <CardContent className="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <h3 className="text-lg font-semibold text-foreground">{course.id}</h3>
              <Badge variant="secondary" className="font-mono text-xs">{course.credits} credits</Badge>
              <Badge variant="outline">{course.department}</Badge>
              {!course.available && <Badge variant="destructive">Full</Badge>}
              {isRegistered(course.id) && (
                <Badge className="bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Registered
                </Badge>
              )}
            </div>

            <h4 className="text-base font-medium text-foreground mb-2">{course.name}</h4>
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{course.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div className="flex items-center text-muted-foreground">
                <Clock className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">{course.schedule}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                <span className="truncate">{course.location}</span>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Users className="h-4 w-4 mr-2 flex-shrink-0" />
                {course.enrolled}/{course.capacity} enrolled
              </div>
            </div>

            {course.prerequisites.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                {hasPrerequisites ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                )}
                <span className="text-xs text-muted-foreground">
                  Prerequisites: {course.prerequisites.join(", ")}
                  {!hasPrerequisites && " (Not met)"}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-3 min-w-[140px]">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Instructor</p>
              <p className="font-medium text-foreground text-sm">{course.instructor}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Tuition</p>
              <p className="text-xl font-bold text-primary">£{course.tuition}</p>
            </div>

            <div className="flex gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" onClick={() => setSelectedCourse(course)}>
                    Details
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-primary">
                      {selectedCourse?.id} - {selectedCourse?.name}
                    </DialogTitle>
                    <DialogDescription>
                      {selectedCourse?.department} • {selectedCourse?.credits} Credits
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-foreground">{selectedCourse?.description}</p>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold text-foreground mb-2">Course Details</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Instructor:</span>
                            <span>{selectedCourse?.instructor}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Schedule:</span>
                            <span>{selectedCourse?.schedule}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Location:</span>
                            <span>{selectedCourse?.location}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Tuition:</span>
                            <span className="font-semibold">£{selectedCourse?.tuition}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-foreground mb-2">Enrollment</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Capacity:</span>
                            <span>{selectedCourse?.capacity}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Enrolled:</span>
                            <span>{selectedCourse?.enrolled}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Available:</span>
                            <span>
                              {selectedCourse?.capacity && selectedCourse?.enrolled
                                ? selectedCourse.capacity - selectedCourse.enrolled
                                : 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {selectedCourse?.prerequisites && selectedCourse.prerequisites.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-foreground mb-2">Prerequisites</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedCourse.prerequisites.map((prereq: string) => (
                            <Badge
                              key={prereq}
                              variant={studentCompletedCourses.includes(prereq) ? "default" : "destructive"}
                            >
                              {prereq}
                              {studentCompletedCourses.includes(prereq) ? " ✓" : " ✗"}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>

              <Button
                size="sm"
                disabled={!canRegister}
                onClick={() => handleRegister(course.id)}
                className="bg-primary hover:bg-primary/90"
              >
                {isRegistered(course.id) ? "Registered" : "Register"}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
