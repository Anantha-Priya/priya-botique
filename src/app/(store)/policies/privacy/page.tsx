import { PolicyPage } from "@/components/store/policy-page";
import { privacyPolicy } from "@/lib/policy-content";

export default function PrivacyPolicyPage() {
  return <PolicyPage content={privacyPolicy} />;
}
