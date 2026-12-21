import { PrimaryButton, SecondaryButton } from "../components/Button";

export default function ButtonsPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper">
      <div className="btn-group">
        <PrimaryButton>Primary</PrimaryButton>
        <SecondaryButton>Secondary</SecondaryButton>
      </div>
    </main>
  );
}
