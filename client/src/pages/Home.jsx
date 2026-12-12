import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="hero">
      <h1>Find skilled workers near you</h1>
      <p>
        Electricians, plumbers, carpenters, painters and more. Book trusted
        workers in minutes.
      </p>
      <Link to="/register" className="btn">Get Started</Link>
    </div>
  );
}