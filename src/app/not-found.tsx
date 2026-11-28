import Link from 'next/link';

export default function NotFound() {
  return <main className="not-found" id="main"><p>ATMAN</p><h1>Page not found.</h1><p>Return to explore the ATMAN fragrance collection.</p><Link className="button" href="/">Back to ATMAN <span aria-hidden="true">↗</span></Link></main>;
}
