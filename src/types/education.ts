export type ProgramType = 'chung-chi' | 'chuyen-de' | 'he-dao-tao' | 'ky-nang';

export type TrainingSystem =
  | 'Sau Đại học'
  | 'Đại học - Cao đẳng'
  | 'Trung cấp'
  | 'Chứng chỉ quốc tế'
  | 'Chứng chỉ nghề'
  | 'Khóa chuyên đề'
  | 'Bồi dưỡng kỹ năng';

export type TimeSlot = 'Sáng' | 'Chiều' | 'Tối' | 'Cuối tuần' | 'Linh hoạt';

export type ActiveSection = 'home' | 'categories' | 'schedule' | 'institutions' | 'guide';

export interface LearnerLocation {
  id: string;
  label: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
}

export interface CategoryGroup {
  id: string;
  name: string;
  description: string;
  subcategories: string[];
}

export interface Institution {
  id: string;
  name: string;
  shortName: string;
  monogram: string;
  emblemAccent: string;
  type: 'Đại học công lập' | 'Cao đẳng chuyên ngành' | 'Trung tâm đào tạo' | 'Học viện nghề';
  address: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  hotline: string;
  accreditation: string;
  systemsOffered: TrainingSystem[];
  description: string;
}

export interface CourseProgram {
  id: string;
  title: string;
  code: string;
  institutionId: string;
  categoryId: string;
  subcategory: string;
  programType: ProgramType;
  trainingSystem: TrainingSystem;
  certificateName: string;
  startDate: string; // YYYY-MM-DD
  scheduleText: string;
  timeSlot: TimeSlot;
  duration: string;
  tuitionVnd: number;
  tuitionNote?: string;
  targetAudience: string;
  summary: string;
  modules: string[];
  campusName: string;
  address: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  isOnline?: boolean;
  featured?: boolean;
  mostViewed?: boolean;
  views: number;
  rating: number;
  seatsLeft: number;
  image?: string;
  postedDate: string;
}

export interface AdmissionNews {
  id: string;
  index: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  body: string[];
  relatedCategoryId?: string;
}

export interface ClassifiedNotice {
  id: string;
  kicker: string;
  headline: string;
  subline: string;
  organizer: string;
  deadline: string;
  venue: string;
  highlightMetric: string;
  filterProgramType?: ProgramType;
  filterCategoryId?: string;
  accentStyle: 'crimson' | 'cobalt' | 'ink' | 'warm';
  details: string[];
}

export interface CareerArticle {
  id: string;
  title: string;
  author: string;
  date: string;
  readTime: string;
  excerpt: string;
  image?: string;
  paragraphs: string[];
  takeaways: string[];
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PollData {
  question: string;
  options: PollOption[];
}

export interface CourseRegistration {
  id: string;
  courseId: string;
  courseTitle: string;
  institutionName: string;
  learnerName: string;
  phone: string;
  email: string;
  preferredSlot: string;
  note: string;
  createdAt: string;
}
