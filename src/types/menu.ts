export interface Opening {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export interface CourseOption {
  label: string;
  name: string;
  description: string;
  allergen: string;
  photo: string;
  photoAlt: string;
}

export interface Course {
  id: string;
  course: string;
  role: string;
  name: string;
  description: string;
  allergen?: string;
  finishNote?: string;
  photo: string;
  photoAlt: string;
  choicePrompt?: string;
  options?: CourseOption[];
}

export interface Closing {
  eyebrow: string;
  title: string;
  note: string;
  photo?: string;
  photoAlt?: string;
}

export interface MenuData {
  opening: Opening;
  courses: Course[];
  closing: Closing;
}
