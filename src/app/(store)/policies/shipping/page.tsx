import { PolicyPage } from "@/components/store/policy-page";
import { shippingPolicy } from "@/lib/policy-content";

export default function ShippingPolicyPage() {
  return <PolicyPage content={shippingPolicy} />;
}
