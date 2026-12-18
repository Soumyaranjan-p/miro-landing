import { PrimaryButton, SecondaryButton } from "../components/Button";

export default function ButtonsPage() {
  return (
    <main
      style={{
        background: "#171717",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div className="btn-group">
        <PrimaryButton>Primary</PrimaryButton>
        <SecondaryButton>Secondary</SecondaryButton>
      </div>
    </main>
  );
}
