import Image from "next/image";
import { useState } from "react";
import OsShell from "../components/os/OsShell";

const collaborators = [
  { name: "Fjällräven", image: "/fjallraven/fjall-e4-0.jpeg" },
  { name: "Next Street Gallery Paris" },
  { name: "Shlag Lab", image: "/stills/garments-61.jpg" },
  { name: "AT5" },
  { name: "Rapha", image: "/stills/outdoors-18.png" },
  { name: "MAAP", image: "/stills/outdoors-19.png" },
  { name: "outside.details", image: "/stills/garments-50.jpg" },
  { name: "analogue.amsterdam" },
  { name: "advanced.research", image: "/stills/garments-51.jpg" },
  { name: "Wesley Verhoeve" },
  { name: "Camera Japan" },
  { name: "That Divine" },
  { name: "raredub", image: "/stills/life-70.jpg" },
  { name: "The Alchemist & Boldy James", image: "/stills/life-30.png" },
  { name: "Negative Feed", image: "/stills/garments-48.jpg" },
  { name: "Art Cage Budapest" },
  {
    name: "EyeShot Magazine",
    image: "/about/eyeshot-magazine.jpg",
    width: 900,
    height: 596,
  },
  { name: "mnfst", image: "/stills/life-75.jpg" },
  { name: "Cheetah bikes", image: "/stills/garments-46.jpg" },
  { name: "The Maker Market" },
  { name: "Haarlem City Blog" },
  { name: "Atlas Obscura" },
  { name: "Upphotographers" },
  { name: "FramePress Magazine" },
  { name: "Dutch Analog" },
  { name: "Shoot It With Film" },
  { name: "36h studio" },
  { name: "Vice" },
  { name: "Bored Panda" },
];

const bookshops = [
  {
    name: "Do You Read Me?",
    location: "Berlin",
    href: "http://www.doyoureadme.de/",
  },
  {
    name: "stacks bookstore",
    location: "Tokyo",
    href: "https://stacksbookstore.jp/",
  },
  {
    name: "Fatbottom",
    location: "Barcelona",
    href: "https://fatbottombooks.com/",
  },
  {
    name: "Classic",
    location: "Paris",
    href: "https://www.classic-paris.com/",
  },
  {
    name: "Terry Bleu",
    location: "Amsterdam",
    href: "https://www.terrybleu.com/",
  },
  {
    name: "Athenaeum Boekhandel & Nieuwscentrum Spui",
    location: "Amsterdam",
    href: "https://athenaeumscheltema.nl/",
  },
  {
    name: "Ruparo",
    location: "Amsterdam",
    href: "https://www.ruparo.nl/",
  },
];

function BookshopLinks({ items = bookshops }) {
  return (
    <ul className="os-bookshops">
      {items.map((shop) => (
        <li key={shop.href}>
          <a
            href={shop.href}
            className="os-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            {shop.name}
          </a>
          <span className="os-bookshop-location">{shop.location}</span>
        </li>
      ))}
    </ul>
  );
}

function ClientMentions({ items = collaborators }) {
  const [active, setActive] = useState(null);

  return (
    <ul className="os-client-mentions">
      {items.map((client) => {
        const hasPreview = Boolean(client.image);
        const isActive = active === client.name;

        return (
          <li
            key={client.name}
            className={
              hasPreview ? "os-client-mention has-preview" : "os-client-mention"
            }
            onMouseEnter={() => hasPreview && setActive(client.name)}
            onMouseLeave={() => setActive(null)}
          >
            <span className="os-client-name">{client.name}</span>
            {isActive && client.image && (
              <Image
                src={client.image}
                alt=""
                width={client.width || 280}
                height={client.height || 356}
                className="os-client-preview-image"
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function About() {
  return (
    <OsShell
      title="About"
      description="About Boris Kirov"
      chrome={{
        title: "About",
      }}
    >
      <div className="os-panel-body">
        <div className="os-about-image">
          <Image
            src="/avatar-3.png"
            alt="Boris Kirov"
            width={640}
            height={640}
            priority
            style={{ width: "100%", height: "auto" }}
          />
        </div>
        <p>
          Hey, I&apos;m Boris (b. 1991) a designer, photographer, creative
          storyteller and speaker. Raised in Sofia, Bulgaria and now based in
          Amsterdam, The Netherlands. I care for details, colours and emotions
          by creating imagery, storytelling &amp; concepts across movement,
          photography and other brain stuff.
        </p>
        <p>
          Not always but I mainly shoot people, outdoors, garments, and always
          and forever the everyday life.
        </p>
        <div className="os-about-accordion" aria-label="About details">
          <details open>
            <summary>Contact</summary>
            <p>
              Mail:{" "}
              <a href="mailto:info@boriskirov.photos" className="os-link">
                info@boriskirov.photos
              </a>
            </p>
            <p>
              Instagram:{" "}
              <a
                href="https://www.instagram.com/boriskirovv/"
                className="os-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                @boriskirovv
              </a>
            </p>
            <p>
              Gumroad:{" "}
              <a
                href="https://boriskirov.gumroad.com"
                className="os-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                boriskirov.gumroad.com
              </a>
            </p>
          </details>
          <details>
            <summary>Newsletter</summary>
            <p>
              I write only when I feel like it.
              <br />
              Sometimes a random post about everyday life, other times a season
              based daily posts accompanied by images. If you want to have a
              read go to{" "}
              <a
                href="https://daynotes.pika.page/"
                className="os-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                my Pika page
              </a>
              .
            </p>
          </details>
          <details>
            <summary>Clients, features and mentions</summary>
            <ClientMentions />
          </details>
          <details>
            <summary>Bookshops and publishing houses</summary>
            <p className="os-bookshops-intro">
              This is an ongoing curated list of locations I really like. I have
              either already worked with them or am planning to in the future.
              Support what you like.
            </p>
            <BookshopLinks />
          </details>
        </div>
      </div>
    </OsShell>
  );
}
