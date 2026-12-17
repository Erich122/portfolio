import { ArrowLeft, ArrowRight } from "lucide-react";
import { email } from "./projects";
import { pages } from "./hosting";

const mail = <a href={"mailto:" + email}>{email}</a>;
export const legalPages = [
  {
    hash: "#/privacy",
    title: "Privacy Policy",
    intro:
      "You can browse my projects and try the demos without an account. If you contact me, I use the information you provide to handle your inquiry.",
    sections: [
      [
        "Who handles your information",
        <>
          I’m Erich Dobre, the data controller for this portfolio. You can reach
          me at {mail} about your information or this policy.
        </>,
      ],
      [
        "Browsing and site security",
        pages ? (
          <>
            GitHub Pages hosts this portfolio. GitHub logs visitor IP addresses
            for security. See{" "}
            <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages">
              GitHub’s hosting documentation
            </a>{" "}
            for details. I do not receive your IP address through the contact
            form.
          </>
        ) : (
          <>
            The server receives your IP address and technical request details to
            deliver pages and protect the contact form. For rate limiting, this
            site uses a keyed identifier derived from your IP address that
            changes every minute. Old counters are cleared by an hourly
            maintenance task. The application does not put message contents or
            raw IP addresses into its error messages.
          </>
        ),
      ],
      [
        "Contacting me",
        pages ? (
          <>
            The form uses your name, reply address and message to prepare an
            email draft on your device. The website does not submit these fields
            to a server. Choosing “Open email app” passes the draft to your mail
            software. I receive it only if you send it. Contact is voluntary.
            You can email me directly instead. Please omit sensitive
            information.
          </>
        ) : (
          <>
            The form asks for your name, email and message and records a
            submission time. All three fields are required to use the form. You
            may use a preferred name. Providing this information is voluntary.
            You can also email me directly. Please leave out passwords,
            sensitive information and other people’s private details.
          </>
        ),
      ],
      [
        "Why I process this data",
        <>
          I rely on legitimate interests under Article 6(1)(f) of the GDPR to
          run and secure this portfolio, limit spam and respond to project or
          professional inquiries. I do not use your messages for advertising,
          profiling or automated decisions about you.
        </>,
      ],
      [
        "Storage and retention",
        pages ? (
          <>
            The public portfolio has no message database. If you send an email,
            I keep the correspondence for as long as needed to reply, handle
            follow-up or meet legal obligations. Your email app may store drafts
            or sent messages according to your settings.
          </>
        ) : (
          <>
            The site encrypts your name, email and message before storing them.
            An hourly task removes submissions older than 90 days. Encrypted
            records may remain in recovery history for up to another seven days.
            The form does not automatically forward submissions to Gmail. Direct
            email and replies are separate correspondence. I keep them for as
            long as needed to handle the conversation and any follow-up or legal
            obligations.
          </>
        ),
      ],
      [
        "Who may receive data",
        pages ? (
          <>
            GitHub hosts the website. I use Gmail to receive and respond to
            email. These services may process data outside the European Economic
            Area. See the{" "}
            <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
              GitHub privacy statement
            </a>{" "}
            and{" "}
            <a href="https://policies.google.com/privacy">
              Google privacy policy
            </a>{" "}
            for information on retention and international transfers. I do not
            sell visitor data. You can contact me at {mail} about these
            services.
          </>
        ) : (
          <>
            I read inquiries. Cloudflare hosts the site and processes network
            requests and encrypted records. I use Gmail for email
            correspondence. These services may process data outside the European
            Economic Area. See the{" "}
            <a href="https://www.cloudflare.com/privacypolicy/">
              Cloudflare privacy policy
            </a>{" "}
            and
            <a href="https://policies.google.com/privacy">
              {" "}
              Google privacy policy
            </a>{" "}
            for details about processing and international transfers. I do not
            sell visitor information. For questions about these providers or
            your information, contact me at {mail}.
          </>
        ),
      ],
      [
        "Cookies, demos and links",
        <>
          The portfolio itself sets no tracking cookies and uses no third-party
          analytics. Fonts and demo assets load from this site. Spectra’s web
          demo uses simulated readings and does not inspect your hardware. If
          you follow a GitHub link,{" "}
          <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
            GitHub’s privacy statement
          </a>{" "}
          applies there.
        </>,
      ],
      [
        "Your right to object",
        <>
          You can object at any time to processing based on legitimate interests
          for reasons related to your situation. I will stop that processing
          unless I can demonstrate compelling legitimate grounds that override
          your interests, rights and freedoms, or I need it for legal claims.
        </>,
      ],
      [
        "Your other rights",
        <>
          You can request access, correction, erasure or restriction of
          processing, and data portability where applicable. Email {mail} with
          your request. I may need to confirm your identity. You can also
          complain to your local data protection authority or{" "}
          <a href="https://www.dataprotection.ro/?page=Plangeri_RGPD&amp;lang=ro">
            Romania’s ANSPDCP
          </a>
          . See the{" "}
          <a href="https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng">GDPR</a>{" "}
          for further details.
        </>,
      ],
    ],
  },
  {
    hash: "#/terms",
    title: "Terms of Use",
    intro:
      "This is Erich Dobre’s personal portfolio. You’re welcome to explore the projects, try the interactive examples and share links to the work.",
    sections: [
      [
        "Using this site",
        <>
          The projects and case studies document my learning and engineering
          work. The website is free to browse. Please use the site lawfully and
          respect the privacy and rights of others.
        </>,
      ],
      [
        "Demos and software",
        <>
          The browser demos illustrate selected features of the desktop
          applications. Aether uses a simplified renderer here. Spectra shows
          simulated data and cannot diagnose your computer. For the actual
          software, review each repository’s documentation, compatibility
          requirements and permissions before running it.
        </>,
      ],
      [
        "Content and licenses",
        <>
          You may link to this portfolio and its public repositories. Check each
          repository or asset for the license that applies before copying,
          modifying or redistributing it. Public availability alone does not
          grant a general license. Third-party materials remain subject to their
          own terms. Contact me if permission is unclear.
        </>,
      ],
      [
        "Responsible use",
        <>
          Please do not disrupt the site, bypass access controls, obtain private
          messages, impersonate others or send spam. If you notice a security
          issue, email me privately at {mail} without including other people’s
          data.
        </>,
      ],
      [
        "Contact and submissions",
        <>
          Only send information you have the right to share. I may use your
          message to consider and respond to your inquiry. Sending a message
          does not create an employment, client or service agreement. Read the{" "}
          <a href="#/privacy">Privacy Policy</a> for details about how I handle
          submissions.
        </>,
      ],
      [
        "External sites and availability",
        <>
          Third-party sites such as GitHub have their own terms. I aim to keep
          project descriptions accurate, but features, availability and
          dependencies can change. I cannot guarantee uninterrupted access or
          that a demo will work on every device. These terms do not limit any
          rights you have under applicable law that cannot be waived.
        </>,
      ],
      [
        "Updates and questions",
        <>
          I may revise these terms as the portfolio changes and will update the
          date on this page. For questions or permission requests, contact Erich
          Dobre at {mail}.
        </>,
      ],
    ],
  },
] as const;
export function Legal({ page }: { page: (typeof legalPages)[number] }) {
  const other = page === legalPages[0] ? legalPages[1] : legalPages[0];
  return (
    <article className="wrap max-w-[780px] py-12 md:py-20">
      <a href="#home" className="textlink mb-10">
        <ArrowLeft size={17} />
        Back to portfolio
      </a>
      <div className="eyebrow">Updated 17 December 2026</div>
      <h1 className="text-5xl md:text-7xl">{page.title}</h1>
      <p className="text-lg mb-10">{page.intro}</p>
      <div className="divide-y divide-edge border-y border-edge">
        {page.sections.map(([title, content], i) => (
          <section key={title} className="py-7">
            <h2 className="flex items-baseline gap-4 mb-3 text-2xl md:text-3xl">
              <span
                aria-hidden="true"
                className="font-mono text-sm tracking-normal text-mint"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              {title}
            </h2>
            <p className="[overflow-wrap:anywhere] [&_a]:text-mint [&_a]:underline [&_a]:underline-offset-4">
              {content}
            </p>
          </section>
        ))}
      </div>
      <div className="flex flex-wrap gap-6 justify-between mt-9">
        <a className="textlink" href="#contact">
          Contact Erich
        </a>
        <a className="textlink" href={other.hash}>
          {other.title}
          <ArrowRight size={17} />
        </a>
      </div>
    </article>
  );
}
