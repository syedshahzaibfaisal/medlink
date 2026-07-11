import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center gap-6 py-16 text-center">
      <h1 className="text-4xl font-bold">
        Find the right doctor, <span className="text-primary">right away</span>
      </h1>
      <p className="max-w-xl text-gray-600">
        Search verified doctors and hospitals by specialty, city, fee, and availability — then book an
        appointment in minutes.
      </p>
      <form action="/search" className="flex w-full max-w-lg gap-2">
        <input
          name="specialty"
          placeholder="e.g. Cardiologist, Dermatologist, Pediatrician"
          className="flex-1 rounded-md border px-4 py-2"
        />
        <button className="rounded-md bg-primary px-5 py-2 font-medium text-white hover:bg-primary-dark">
          Search
        </button>
      </form>
      <div className="flex gap-6 pt-4 text-sm text-gray-500">
        <Link href="/search">Browse all doctors</Link>
        <Link href="/hospitals">Browse hospitals</Link>
      </div>
    </div>
  );
}
