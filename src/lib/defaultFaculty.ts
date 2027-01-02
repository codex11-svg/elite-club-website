import type { FacultyMember } from "@/types";

export const defaultFaculty: FacultyMember[] = [
  {
    id: 1,
    name: "Dr Geeta Tushar Desai",
    designation: "Head of Department & Faculty Mentor",
    department: "Electronics & Computer Science Engineering, AIKTC",
    joiningDate: "July 18, 2016",
    email: "hod.et@aiktc.ac.in",
    specialization: "Image Processing, Machine learning and remote sensing",
    image: "/faculty/dr-geeta-desai.jpg",
    bio: "Guiding the Department of Electronics & Computer Science Engineering and mentoring The Elite Club at AIKTC, New Panvel.",
    coursesTaught: "",
    awards: "",
    isVisible: true,
  },
  {
    id: 2,
    name: "Muhammed Ismaeel Ab Saeed Shaikh",
    designation: "Faculty Coordinator",
    department: "Electronics & Computer Science Engineering, AIKTC",
    joiningDate: "January 7, 2025",
    email: "ismaeel.shaikh123@gmail.com",
    specialization: "Cyber security, Networking, Electronic Devices, Linux, Embedded System.",
    image: "/faculty/prof-ismaeel-shaikh.jpg",
    bio: "Supporting hands-on technical initiatives, embedded systems labs, networking workshops, and cybersecurity learning with The Elite Club.",
    coursesTaught: "",
    awards: "",
    isVisible: true,
  },
];
