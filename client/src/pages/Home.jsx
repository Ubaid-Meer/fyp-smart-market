import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-24 text-center">
      <h1 className="mb-4 text-4xl font-bold text-gray-900 sm:text-5xl">
        Find skilled workers near you
      </h1>
      <p className="mb-8 text-lg text-gray-600">
        Electricians, plumbers, carpenters, painters and more. Book trusted
        workers in minutes.
      </p>
<div className="flex justify-center gap-3">
  <Link to="/workers" className="btn px-6 py-3 text-base">Browse Workers</Link>
  <Link to="/register" className="btn-outline px-6 py-3 text-base">Get Started</Link>
</div>   
 </div>
  );
}