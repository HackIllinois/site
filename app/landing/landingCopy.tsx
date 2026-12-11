// The landing page's words that sit on painted art: the stat frames, the
// testimonial boards and the Howdy note. Both layouts render them as live
// text from here, so the desktop and phone copy cannot drift apart.

export const stats = ["800+ hackers", "80 unique schools", "226 projects"];

type Run = string | { bold: string };

export type Testimonial = { quote: Run[]; author: string };

export const testimonials: Testimonial[] = [
    {
        quote: [
            "“Did the HackOutlaws Pro path this year and the Shark Tank showcase was a ",
            { bold: "different level" },
            ". Presenting to actual company reps and having to defend your technical decisions on the spot is something ",
            { bold: "you can’t replicate in class" },
            ". Even though we didn’t take the grand prize, it was the ",
            { bold: "most valuable 36 hours of my undergrad.”" }
        ],
        author: "S.V. | Senior, CS + Statistics"
    },
    {
        quote: [
            "“I was nervous going in as a first-year with barely any project experience. ",
            { bold: "HackIllinois made it feel welcoming" },
            " though. I teamed up with people I met at the team formation event and we built something functional by Sunday morning. Can’t wait to come back next year with more experience.”"
        ],
        author: "S.L. | Freshman, Computer Science"
    },
    {
        quote: [
            "“The John Deere hardware track was the perfect excuse to finally ",
            { bold: "combine software and hardware in a real project" },
            ". Getting to work with actual components and compete for the Best Hardware Hack was a different experience from your typical app-building hackathon. HackIllinois didn’t disappoint.”"
        ],
        author: "P.S. | Junior, Electrical & Computer Engineering"
    }
];

/** A testimonial's quote, with its bold runs. */
export function QuoteText({ quote }: { quote: Run[] }) {
    return quote.map((run, i) =>
        typeof run === "string" ? run : <strong key={i}>{run.bold}</strong>
    );
}

/** The Howdy Hackers letter. Each layout styles the greeting and sign-off. */
export function HowdyLetter({
    className,
    greetingClassName,
    signoffClassName
}: {
    className?: string;
    greetingClassName?: string;
    signoffClassName?: string;
}) {
    return (
        <div className={className}>
            <p className={greetingClassName}>Howdy Hackers!</p>
            <p>
                HackIllinois has always been powered by passionate people who
                love creating, problem solving, and making a lasting impact on
                the community around them. Behind the scenes, our team has been
                pouring months of creativity and dedication into making this an
                unforgettable{" "}
                {/* Non-breaking spaces: these three words never split. */}
                weekend&nbsp;for&nbsp;y’all.
            </p>
            <p>
                We’ve got a whole lot of Midwest heart and plenty of surprises
                in store. We can’t wait to see y’all build incredible projects
                and even better memories this February.
            </p>
            <p>
                Saddle up, it’s time to <strong>forge your frontier</strong>!
            </p>
            <p className={signoffClassName}>— The HackIllinois Team</p>
        </div>
    );
}
