import { LegalPage } from "@/components/legal/legal-page";

export default function Page() {
  return (
    <LegalPage title="Privacy in the local preview" description="Zoey stores your account and meeting list in the configured PostgreSQL database.">
      <p>Use test data. Recording and AI services are optional and can send meeting content to external providers when configured. Ask the person running this instance to remove your account data.</p>
    </LegalPage>
  );
}
