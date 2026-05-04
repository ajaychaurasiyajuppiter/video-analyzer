import { Link } from "react-router-dom";
import logo from "../assets/logo-favicon.jpg.jpeg";

export default function Sidebar() {
  return (
    <div className="w-64 h-screen bg-[#0F172A] p-5">
      
      <img src={logo} alt="Logo" className="w-20 h-20 mb-4 rounded-lg" />

      <h1 className="text-xl font-bold mb-6 text-white">Video Analyzer</h1>

      <ul className="space-y-4">
        <li>
          <Link to="/" className="text-blue-400">Dashboard</Link>
        </li>
      </ul>
    </div>
  );
}