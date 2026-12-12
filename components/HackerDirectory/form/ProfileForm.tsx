"use client";

import {
    Check,
    CheckSquare,
    Circle,
    CircleNotch,
    ImageSquare,
    Plus,
    RadioButton,
    Square,
    Warning,
    X
} from "@phosphor-icons/react";
import Image from "next/image";
import {
    useState,
    type ChangeEvent,
    type Dispatch,
    type DragEvent,
    type ReactNode,
    type SetStateAction
} from "react";
import { PaceIcons } from "@/components/HackerDirectory/ui/PaceIcons";
import { Select } from "@/components/HackerDirectory/ui/Select";
import {
    checkHeadshot,
    removeHeadshot,
    uploadHeadshot
} from "@/util/directory/client";
import {
    AVATARS,
    HEADSHOT_TYPES,
    IDEAS,
    INTERESTS,
    LIMITS,
    MAX_INTERESTS,
    PACES,
    PROMPTS,
    PRONOUNS,
    ROLES,
    SEEKING_OPTIONS
} from "@/util/directory/constants";
import { isAvatar, isPhoto, MISSING } from "@/util/directory/profile";
import type { Pace, Profile, Role } from "@/util/directory/types";
import styles from "./form.module.scss";

function Field({
    label,
    hint,
    limit,
    value,
    children
}: {
    label?: ReactNode;
    hint?: ReactNode;
    limit?: number;
    value?: string;
    children: ReactNode;
}) {
    return (
        <div className={styles.field}>
            {label && <div className={styles.q}>{label}</div>}
            {hint && <div className={styles.hint}>{hint}</div>}
            {children}
            {limit !== undefined && (
                <div className={styles.limit}>
                    {value?.length
                        ? `${value.length}/${limit}`
                        : `${limit} chars`}
                </div>
            )}
        </div>
    );
}

const ACCEPT = HEADSHOT_TYPES.join(",");

/** What to say under a field Adonix flagged when publishing. */
const MISSING_HINTS: Record<keyof typeof MISSING, string> = {
    name: "Add a display name to publish.",
    role: "Pick at least one role to publish.",
    skill: "Add at least one skill to publish.",
    interest: "Pick at least one interest to publish.",
    contact: "Add one way to reach you to publish."
};

function Missing({
    missing,
    field
}: {
    missing: string[];
    field: keyof typeof MISSING;
}) {
    if (!missing.includes(MISSING[field])) return null;
    return (
        <div className={styles.error} role="alert">
            <Warning size={16} weight="fill" />
            {MISSING_HINTS[field]}
        </div>
    );
}

type Props = {
    value: Profile;
    /** Takes updater functions too, since a headshot upload can finish after other edits. */
    onChange: Dispatch<SetStateAction<Profile>>;
    /** Fields Adonix said are missing when publishing (422 `missing`). Shown next to each field. */
    missing?: string[];
    /** Name, email and school come from registration and are shown read-only. */
    registered?: boolean;
    /** School from registration, shown under the name when registered. */
    school?: string | null;
};

export function ProfileForm({
    value: p,
    onChange,
    missing = [],
    registered = false,
    school = null
}: Props) {
    const [uploadError, setUploadError] = useState("");
    const [uploading, setUploading] = useState(false);
    const [customInterest, setCustomInterest] = useState<string | null>(null);
    const [paceHint, setPaceHint] = useState<Pace | null>(null);
    const [dragging, setDragging] = useState(false);
    const [useOther, setUseOther] = useState(() =>
        p.pronouns.some(x => !PRONOUNS.includes(x))
    );

    const set = <K extends keyof Profile>(key: K, v: Profile[K]) =>
        onChange({ ...p, [key]: v });
    const setContact = (key: keyof Profile["contact"], v: string) =>
        onChange({ ...p, contact: { ...p.contact, [key]: v } });

    const standardPronouns = p.pronouns.filter(x => PRONOUNS.includes(x));
    const otherPronouns = p.pronouns
        .filter(x => !PRONOUNS.includes(x))
        .join(", ");

    function togglePronoun(x: string) {
        const next = p.pronouns.includes(x)
            ? p.pronouns.filter(y => y !== x)
            : [...p.pronouns, x];
        set("pronouns", next);
    }

    function toggleRole(r: Role) {
        set(
            "roles",
            p.roles.includes(r) ? p.roles.filter(x => x !== r) : [...p.roles, r]
        );
    }

    function setOtherPronouns(text: string) {
        set("pronouns", [...standardPronouns, ...(text ? [text] : [])]);
    }

    /** Uploads straight to S3, confirms with Adonix, then takes the headshot url from the returned Me. */
    async function handleFile(file: File | undefined) {
        if (!file || uploading) return;
        const problem = checkHeadshot(file);
        if (problem) {
            setUploadError(problem);
            return;
        }
        setUploadError("");
        setUploading(true);
        try {
            const me = await uploadHeadshot(file);
            onChange(prev => ({ ...prev, headshot: me.profile.headshot }));
        } catch (e) {
            setUploadError((e as Error).message);
        } finally {
            setUploading(false);
        }
    }

    async function removePhoto() {
        setUploadError("");
        setUploading(true);
        try {
            const me = await removeHeadshot();
            const headshot = me.profile.headshot;
            onChange(prev => ({
                ...prev,
                headshot,
                caption: headshot ? prev.caption : ""
            }));
        } catch (e) {
            setUploadError((e as Error).message);
        } finally {
            setUploading(false);
        }
    }

    function removeHeadshotOrAvatar() {
        if (isPhoto(p.headshot)) removePhoto();
        else onChange({ ...p, headshot: null, caption: "" });
    }

    const fileInput = (
        <input
            type="file"
            accept={ACCEPT}
            className="sr-only"
            disabled={uploading}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
                handleFile(e.target.files?.[0]);
                e.target.value = "";
            }}
        />
    );

    function onDrop(e: DragEvent) {
        e.preventDefault();
        setDragging(false);
        handleFile(e.dataTransfer.files[0]);
    }

    function toggleInterest(i: string) {
        if (p.interests.includes(i))
            set(
                "interests",
                p.interests.filter(x => x !== i)
            );
        else if (p.interests.length < MAX_INTERESTS)
            set("interests", [...p.interests, i]);
    }

    const allInterests = [
        ...INTERESTS,
        ...p.interests.filter(i => !INTERESTS.includes(i))
    ];
    const atInterestCap = p.interests.length >= MAX_INTERESTS;

    return (
        <div className={styles.form}>
            <section className={styles.section}>
                <h3 className={styles.sectionTitle}>General</h3>

                {registered ? (
                    <>
                        <Field label="Name">
                            <input
                                className="input"
                                value={p.name}
                                readOnly
                                aria-readonly
                            />
                            <div className={styles.help}>
                                From your HackIllinois registration.
                            </div>
                        </Field>
                        <Field label="School">
                            <input
                                className="input"
                                value={school ?? ""}
                                placeholder="Not on your registration"
                                readOnly
                                aria-readonly
                            />
                            <div className={styles.help}>
                                From your HackIllinois registration.
                            </div>
                        </Field>
                    </>
                ) : (
                    <Field label="Display name">
                        <input
                            className="input"
                            placeholder="Enter your display name"
                            maxLength={LIMITS.name}
                            value={p.name}
                            onChange={e => set("name", e.target.value)}
                        />
                        <div className={styles.help}>
                            This is the name on your hacker profile.
                        </div>
                        <Missing missing={missing} field="name" />
                    </Field>
                )}

                <Field
                    label="Your role at HackIllinois"
                    hint="Pick all that apply."
                >
                    <div className={styles.checks}>
                        {ROLES.map(r => {
                            const on = p.roles.includes(r.value);
                            return (
                                <button
                                    key={r.value}
                                    type="button"
                                    className={styles.checkRow}
                                    role="checkbox"
                                    aria-checked={on}
                                    onClick={() => toggleRole(r.value)}
                                >
                                    {on ? (
                                        <CheckSquare
                                            size={20}
                                            weight="fill"
                                            className={styles.checkOn}
                                        />
                                    ) : (
                                        <Square
                                            size={20}
                                            className={styles.checkOff}
                                        />
                                    )}
                                    {r.label}
                                </button>
                            );
                        })}
                    </div>
                    <Missing missing={missing} field="role" />
                </Field>

                <Field label="Preferred pronouns">
                    <div className={styles.checks}>
                        {PRONOUNS.map(x => (
                            <button
                                key={x}
                                type="button"
                                className={styles.checkRow}
                                role="checkbox"
                                aria-checked={p.pronouns.includes(x)}
                                onClick={() => togglePronoun(x)}
                            >
                                {p.pronouns.includes(x) ? (
                                    <CheckSquare
                                        size={20}
                                        weight="fill"
                                        className={styles.checkOn}
                                    />
                                ) : (
                                    <Square
                                        size={20}
                                        className={styles.checkOff}
                                    />
                                )}
                                {x}
                            </button>
                        ))}
                        <button
                            type="button"
                            className={styles.checkRow}
                            role="checkbox"
                            aria-checked={useOther}
                            onClick={() => {
                                if (useOther) setOtherPronouns("");
                                setUseOther(!useOther);
                            }}
                        >
                            {useOther ? (
                                <CheckSquare
                                    size={20}
                                    weight="fill"
                                    className={styles.checkOn}
                                />
                            ) : (
                                <Square size={20} className={styles.checkOff} />
                            )}
                            Other
                        </button>
                    </div>
                    {useOther && (
                        <div className={styles.indent}>
                            <input
                                className="input"
                                aria-label="Other pronouns"
                                placeholder="it/its, e/em/eir"
                                value={otherPronouns}
                                maxLength={40}
                                onChange={e => setOtherPronouns(e.target.value)}
                            />
                            <div className={styles.help}>
                                Separate sets of pronouns by a comma.
                            </div>
                        </div>
                    )}
                </Field>

                <Field
                    label="Upload your headshot"
                    hint="Show off your personality with your headshot!"
                >
                    {p.headshot ? (
                        <div
                            className={styles.uploaded}
                            aria-busy={uploading || undefined}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={p.headshot}
                                alt="Your headshot"
                                data-busy={uploading || undefined}
                            />
                            <div className={styles.uploadedSide}>
                                <input
                                    className="input"
                                    aria-label="Caption"
                                    placeholder="Caption it!"
                                    maxLength={LIMITS.caption}
                                    value={p.caption}
                                    onChange={e =>
                                        set("caption", e.target.value)
                                    }
                                />
                                <div className={styles.uploadedActions}>
                                    {uploading ? (
                                        <span
                                            className={styles.uploading}
                                            role="status"
                                        >
                                            <CircleNotch
                                                size={16}
                                                className={styles.spin}
                                            />
                                            Updating your photo
                                        </span>
                                    ) : (
                                        <>
                                            <label className="btn btn-sm">
                                                {isAvatar(p.headshot)
                                                    ? "Upload a photo"
                                                    : "Replace"}
                                                {fileInput}
                                            </label>
                                            <button
                                                type="button"
                                                className="btn-link"
                                                onClick={removeHeadshotOrAvatar}
                                            >
                                                Remove
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <label
                            className={styles.drop}
                            data-dragging={dragging || undefined}
                            aria-busy={uploading || undefined}
                            onDragOver={e => {
                                e.preventDefault();
                                setDragging(true);
                            }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={onDrop}
                        >
                            {uploading ? (
                                <>
                                    <CircleNotch
                                        size={32}
                                        className={styles.spin}
                                    />
                                    <span role="status">
                                        Uploading your photo
                                    </span>
                                </>
                            ) : (
                                <>
                                    <ImageSquare size={32} />
                                    <span>
                                        <strong>Upload a file</strong> or drag
                                        and drop
                                    </span>
                                    <small>PNG, JPG or WebP up to 5 MB</small>
                                </>
                            )}
                            {fileInput}
                        </label>
                    )}
                    {uploadError && (
                        <div className={styles.error} role="alert">
                            <Warning size={16} weight="fill" />
                            {uploadError}
                        </div>
                    )}
                    {!isPhoto(p.headshot) && (
                        <div className={styles.avatarPick}>
                            <div className={styles.help}>Or pick an avatar</div>
                            <div
                                className={styles.avatars}
                                role="radiogroup"
                                aria-label="Avatar"
                            >
                                {AVATARS.map(src => (
                                    <button
                                        key={src}
                                        type="button"
                                        role="radio"
                                        aria-checked={p.headshot === src}
                                        aria-label={`Avatar ${src.match(/\d+/)?.[0] ?? ""}`}
                                        className={styles.avatar}
                                        disabled={uploading}
                                        onClick={() =>
                                            set(
                                                "headshot",
                                                p.headshot === src ? null : src
                                            )
                                        }
                                    >
                                        <Image
                                            src={src}
                                            alt=""
                                            width={40}
                                            height={40}
                                            unoptimized
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className={styles.help}>
                        Photos save as soon as they upload. Everything else
                        saves with the form.
                    </div>
                </Field>

                <Field
                    label="Break the ice!"
                    hint="Pick a prompt to show future teammates your vibe, building style, or hacking philosophy."
                    limit={LIMITS.promptAnswer}
                    value={p.promptAnswer}
                >
                    <Select
                        label="Prompt"
                        value={p.prompt || null}
                        placeholder="Select a prompt"
                        options={PROMPTS.map(x => ({ value: x, label: x }))}
                        onChange={v => set("prompt", v)}
                    />
                    <textarea
                        className={`textarea ${styles.below}`}
                        aria-label="Your answer"
                        placeholder="Start typing here..."
                        maxLength={LIMITS.promptAnswer}
                        value={p.promptAnswer}
                        onChange={e => set("promptAnswer", e.target.value)}
                    />
                </Field>

                <Field
                    label="What are your strongest skills?"
                    hint="List up to 3 fields that show off your technical or creative skills!"
                >
                    {[0, 1, 2].map(i => (
                        <div key={i} className={styles.skill}>
                            <label
                                htmlFor={`skill-${i}`}
                                className={styles.skillLabel}
                            >
                                Skill {i + 1} <em>Optional</em>
                            </label>
                            <input
                                id={`skill-${i}`}
                                className="input"
                                placeholder="Describe your skill"
                                maxLength={LIMITS.skill}
                                value={p.skills[i] ?? ""}
                                onChange={e =>
                                    set(
                                        "skills",
                                        [0, 1, 2].map(j =>
                                            j === i
                                                ? e.target.value
                                                : (p.skills[j] ?? "")
                                        )
                                    )
                                }
                            />
                            <div className={styles.limit}>
                                {p.skills[i]?.length
                                    ? `${p.skills[i].length}/${LIMITS.skill}`
                                    : `${LIMITS.skill} chars`}
                            </div>
                        </div>
                    ))}
                    <Missing missing={missing} field="skill" />
                </Field>
            </section>

            <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Your Interests</h3>
                <Field
                    label="What are your project interests?"
                    hint="Please select up to your top 5 project topics you're interested in building!"
                >
                    <div className={styles.interests}>
                        {allInterests.map(i => {
                            const on = p.interests.includes(i);
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    className={on ? "chip" : "chip chip-off"}
                                    aria-pressed={on}
                                    disabled={!on && atInterestCap}
                                    onClick={() => toggleInterest(i)}
                                >
                                    {i}
                                    {on && <X size={14} weight="bold" />}
                                </button>
                            );
                        })}
                        {customInterest === null ? (
                            <button
                                type="button"
                                className="chip chip-off"
                                aria-label="Add your own interest"
                                disabled={atInterestCap}
                                onClick={() => setCustomInterest("")}
                            >
                                <Plus size={14} weight="bold" />
                            </button>
                        ) : (
                            <form
                                className={styles.customInterest}
                                onSubmit={e => {
                                    e.preventDefault();
                                    const v = customInterest.trim();
                                    if (v && !p.interests.includes(v))
                                        set("interests", [...p.interests, v]);
                                    setCustomInterest(null);
                                }}
                            >
                                <input
                                    autoFocus
                                    className="input"
                                    aria-label="Your own interest"
                                    placeholder="Your own"
                                    maxLength={30}
                                    value={customInterest}
                                    onChange={e =>
                                        setCustomInterest(e.target.value)
                                    }
                                    onBlur={() =>
                                        !customInterest.trim() &&
                                        setCustomInterest(null)
                                    }
                                />
                                <button
                                    type="submit"
                                    className="btn btn-sm"
                                    aria-label="Add interest"
                                >
                                    <Check size={14} weight="bold" />
                                </button>
                            </form>
                        )}
                    </div>
                    <Missing missing={missing} field="interest" />
                </Field>
                <Field
                    label="What are you looking to get out of your experience at HackIllinois?"
                    limit={LIMITS.why}
                    value={p.why}
                >
                    <textarea
                        className="textarea"
                        aria-label="What you want out of HackIllinois"
                        placeholder="Start typing here..."
                        maxLength={LIMITS.why}
                        value={p.why}
                        onChange={e => set("why", e.target.value)}
                    />
                </Field>
            </section>

            <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Your team</h3>
                <Field label="Are you looking for teammates?">
                    <div className={styles.checks} role="radiogroup">
                        {[
                            { value: true, label: "Yes, I'm looking" },
                            { value: false, label: "No, not right now" }
                        ].map(o => {
                            const on = p.lookingForTeam === o.value;
                            return (
                                <button
                                    key={o.label}
                                    type="button"
                                    className={styles.checkRow}
                                    role="radio"
                                    aria-checked={on}
                                    onClick={() =>
                                        onChange(prev => ({
                                            ...prev,
                                            lookingForTeam: o.value,
                                            // No count without looking
                                            seeking: o.value
                                                ? prev.seeking
                                                : null
                                        }))
                                    }
                                >
                                    {on ? (
                                        <RadioButton
                                            size={20}
                                            weight="fill"
                                            className={styles.checkOn}
                                        />
                                    ) : (
                                        <Circle
                                            size={20}
                                            className={styles.checkOff}
                                        />
                                    )}
                                    {o.label}
                                </button>
                            );
                        })}
                    </div>
                    <div className={styles.help}>
                        Shows a &ldquo;Looking for teammates&rdquo; tag on your
                        card.
                    </div>
                </Field>
                {p.lookingForTeam && (
                    <Field
                        label="How many teammates do you want? (optional)"
                        hint="Teams of up to 4 hackers are permitted, including you."
                    >
                        <Select
                            label="Teammates you want"
                            value={p.seeking}
                            placeholder="Select an option"
                            options={SEEKING_OPTIONS}
                            onChange={v => set("seeking", v)}
                        />
                    </Field>
                )}
                <Field label="Do you have a project idea?">
                    <div className={styles.checks} role="radiogroup">
                        {IDEAS.map(o => {
                            const on = p.idea === o.value;
                            return (
                                <button
                                    key={o.value}
                                    type="button"
                                    className={styles.checkRow}
                                    role="radio"
                                    aria-checked={on}
                                    title={o.hint}
                                    onClick={() =>
                                        set("idea", on ? null : o.value)
                                    }
                                >
                                    {on ? (
                                        <RadioButton
                                            size={20}
                                            weight="fill"
                                            className={styles.checkOn}
                                        />
                                    ) : (
                                        <Circle
                                            size={20}
                                            className={styles.checkOff}
                                        />
                                    )}
                                    {o.label}
                                </button>
                            );
                        })}
                    </div>
                </Field>
                <Field
                    label="Your weekend pace"
                    hint="Match your personal intensity level with the type of team flow you're looking for."
                >
                    <div
                        className={styles.paces}
                        role="radiogroup"
                        aria-label="Your weekend pace"
                    >
                        {PACES.map(o => (
                            <div key={o.value} className={styles.paceWrap}>
                                {paceHint === o.value && (
                                    <div
                                        role="tooltip"
                                        className={styles.paceTip}
                                    >
                                        {o.hint}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={p.pace === o.value}
                                    className={styles.paceTile}
                                    onClick={() => set("pace", o.value)}
                                    onPointerEnter={() => setPaceHint(o.value)}
                                    onPointerLeave={() => setPaceHint(null)}
                                    onFocus={() => setPaceHint(o.value)}
                                    onBlur={() => setPaceHint(null)}
                                >
                                    <PaceIcons pace={o.value} />
                                    {o.label}
                                </button>
                            </div>
                        ))}
                    </div>
                </Field>
                <Field
                    label="What are you looking for in teammates?"
                    limit={LIMITS.lookingFor}
                    value={p.lookingFor}
                >
                    <textarea
                        className="textarea"
                        aria-label="What you're looking for in teammates"
                        placeholder="Start typing here..."
                        maxLength={LIMITS.lookingFor}
                        value={p.lookingFor}
                        onChange={e => set("lookingFor", e.target.value)}
                    />
                </Field>
            </section>

            <section className={styles.section}>
                <h3 className={styles.sectionTitle}>How to reach you</h3>
                <p className={styles.para}>
                    This is how other hackers will contact you. There’s no
                    messaging in the directory, so they’ll email you or reach
                    out on the other links you add. You can update these any
                    time.
                </p>
                <div className={styles.contactGrid}>
                    <label className={styles.contactWide}>
                        <div className={styles.q}>Email</div>
                        <input
                            className="input"
                            type="email"
                            autoComplete="email"
                            placeholder="you@illinois.edu"
                            maxLength={LIMITS.handle}
                            value={p.contact.email}
                            readOnly={registered}
                            aria-readonly={registered || undefined}
                            onChange={e => setContact("email", e.target.value)}
                        />
                        <div className={styles.help}>
                            {registered
                                ? "Hackers reach out here first. It's the email from your HackIllinois registration."
                                : "Hackers reach out here first. We filled in your account email; change it to whichever inbox you check."}
                        </div>
                    </label>
                    <label>
                        <div className={styles.q}>LinkedIn</div>
                        <input
                            className="input"
                            placeholder="Paste LinkedIn"
                            maxLength={LIMITS.handle}
                            value={p.contact.linkedin}
                            onChange={e =>
                                setContact("linkedin", e.target.value)
                            }
                        />
                    </label>
                    <label>
                        <div className={styles.q}>Discord</div>
                        <input
                            className="input"
                            placeholder="Enter Discord tag"
                            maxLength={LIMITS.handle}
                            value={p.contact.discord}
                            onChange={e =>
                                setContact("discord", e.target.value)
                            }
                        />
                    </label>
                    <label>
                        <div className={styles.q}>X / Twitter</div>
                        <input
                            className="input"
                            placeholder="Enter X username"
                            maxLength={LIMITS.handle}
                            value={p.contact.x}
                            onChange={e => setContact("x", e.target.value)}
                        />
                    </label>
                </div>
                <Missing missing={missing} field="contact" />
            </section>
        </div>
    );
}
