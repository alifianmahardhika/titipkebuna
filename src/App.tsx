import { Link, Route, Switch } from "wouter";
import Home from "./pages/Home";
import TripDetail from "./pages/TripDetail";
import Admin from "./pages/Admin";
import CheckOrder from "./pages/CheckOrder";

export default function App() {
  return (
    <div className="min-h-dvh flex flex-col">
      <header className="border-b border-stone-200 bg-white/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-bold text-lg text-rose-600">
            ✈️ Titip ke Buna
          </Link>
          <Link href="/cek" className="text-sm font-medium text-stone-600">
            🔎 Cek titipan
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/trip/:slug" component={TripDetail} />
          <Route path="/cek/:code?" component={CheckOrder} />
          <Route path="/admin" component={Admin} />
          <Route>
            <p className="py-20 text-center text-stone-500">Halaman tidak ditemukan.</p>
          </Route>
        </Switch>
      </main>
      <footer className="py-6 text-center text-xs text-stone-400">© Titip ke Buna</footer>
    </div>
  );
}
