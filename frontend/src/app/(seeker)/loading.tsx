// Shown for a moment while a student page loads (also gives every page its own Suspense boundary).
export default function Loading() {
  return <div className="sk-pageload" aria-busy="true" aria-label="Loading" />;
}
