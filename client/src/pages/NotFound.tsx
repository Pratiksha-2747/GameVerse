import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center text-slate-100">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <Link className="mt-4 text-cyan-400 underline underline-offset-4" to="/">
        Return to GameVerse
      </Link>
    </main>
  );
}
