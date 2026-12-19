export type SessionUser = {
  id: string;
  name: string;
  email: string;
  instituteCode: string;
  role: string;
  subscriptions?: {
    boards: string[];
    classes: string[];
    subjects: string[];
  };
};