import Link from "next/link";

const stories = [
  { title: "The quiet return of industrial confidence", author: "Project Bihar", section: "Economy", image: "industrial-confidence" },
  { title: "The aspiration map is changing", author: "Aditi Sinha", section: "Society", image: "aspiration-map" },
  { title: "A river, a republic, a memory", author: "Project Bihar", section: "History", image: "river-republic" },
  { title: "Why Bihar’s small cities matter", author: "Rohan Prakash", section: "Cities", image: "small-cities" },
  { title: "The patient work of building institutions", author: "Nandini Kumar", section: "Public Life", image: "institutions" },
  { title: "What a cultural renaissance could look like", author: "Ananya Jha", section: "Culture", image: "culture" },
];

function Header() {
  return <header className="publication-header"><button className="menu-button" aria-label="Open menu"><i /><i /><i /></button><Link href="/" className="publication-logo">Prōject Bihar</Link><div className="publication-actions"><a href="https://project-bihar-biid.vercel.app/" target="_blank">Dashboard</a><a href="https://x.com/ProjectBihar" target="_blank">Follow</a></div></header>;
}

export default function Home() {
  return <main><Header /><section className="lead-story publication-width"><article className="lead-copy"><p className="kicker">FEATURE · BIHAR’S FUTURE</p><h1>What Bihar’s next decade can look like</h1><p className="lead-byline">BY PROJECT BIHAR</p><p className="lead-summary">The future is not preordained. It is shaped by the choices, institutions, and imagination we put in motion today.</p><Link className="read-link" href="/journal/bihars-next-decade">Read the essay <span>→</span></Link></article><Link className="lead-art" href="/journal/bihars-next-decade" aria-label="Read What Bihar’s next decade can look like"><span>Patna · Project Bihar</span></Link></section><section className="story-grid publication-width">{stories.map((story) => <article className="story" key={story.image}><Link href={`/journal/${story.image}`} className={`story-art ${story.image}`} aria-label={`Read ${story.title}`} /><div className="story-meta"><span>ESSAY</span><span>{story.section}</span></div><h2><Link href={`/journal/${story.image}`}>{story.title}</Link></h2><p className="story-author">{story.author}</p></article>)}</section><section className="collection"><div className="publication-width"><p className="collection-label">MOST READ</p><div className="story-grid compact">{stories.slice(0, 3).map((story) => <article className="story" key={`popular-${story.image}`}><Link href={`/journal/${story.image}`} className={`story-art ${story.image}`} /><div className="story-meta"><span>ESSAY</span><span>{story.section}</span></div><h2><Link href={`/journal/${story.image}`}>{story.title}</Link></h2><p className="story-author">{story.author}</p></article>)}</div></div></section><section className="newsletter"><p>PROJECT BIHAR LETTER</p><h2>A thoughtful dispatch from Bihar.</h2><form><input type="email" aria-label="Email address" placeholder="Email address" /><button>Subscribe</button></form></section><Footer /></main>;
}

export function Footer() { return <footer className="publication-footer publication-width"><div className="publication-logo">Prōject Bihar</div><div><p>Ideas, evidence, and stories for Bihar’s next chapter.</p><small>© 2026 Project Bihar</small></div><div><p>Explore</p><Link href="/">Journal</Link><br /><a href="https://project-bihar-biid.vercel.app/">Dashboard</a></div><div><p>Follow</p><a href="https://x.com/ProjectBihar">X / Twitter</a></div></footer>; }
