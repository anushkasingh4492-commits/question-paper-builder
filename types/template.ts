export interface Template {
  templateName?: string;
  instituteName?: string;
  schoolName?: string;
  headerText?: string;
  headerColor?: string;
  headerTextColor?: string;
  headerBackgroundColor?: string;
  headerAlignment?: "left" | "center" | "right";
  logo?: string;
  logoPosition?: string;
  logoSize?: number;
  fontFamily?: string;
  headingFont?: number;
  questionFont?: number;
  questionSpacing?: number;
  margin?: number | string;
  questionColor?: string;
  spacing?: string;
  showMarks?: boolean;
  showPageNumbers?: boolean;
  footer?: string;
  footerFontFamily?: string;
  footerFontSize?: number;
  footerTextColor?: string;
  footerBackgroundColor?: string;
  footerAlignment?: "left" | "center" | "right";
}
