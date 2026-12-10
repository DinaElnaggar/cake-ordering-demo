import Link from "next/link";

export default function Denied() {
  return (
    <div className="card max-w-lg">
      <h1 className="text-xl font-bold">Not allowed</h1>
      <p className="mt-2 text-stone-600">Your role does not have access to this page. Order staff can manage orders and view customers; only the owner manages products, categories and admins.</p>
      <Link href="/admin" className="btn mt-4">Back to orders</Link>
    </div>
  );
}
