"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  FolderPlus,
  LoaderCircle,
  Plus,
  X,
} from "lucide-react";

import { ApiError } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import {
  PRIORITY_META,
  SKILL_OPTIONS,
} from "@/lib/client/request-display";
import { useDialogFocusTrap } from "@/lib/client/use-dialog";
import {
  validateCreateRequestInput,
  type CreateRequestField,
  type CreateRequestFieldErrors,
  type CreateRequestInput,
} from "@/lib/validation/request";
import { PRIORITIES, type Priority, type Skill } from "@/types";

interface RequestFormProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: CreateRequestInput) => Promise<void>;
}

const EFFORT_OPTIONS = [1, 2, 3, 4, 5] as const;
const ERROR_FIELDS: readonly CreateRequestField[] = [
  "title",
  "priority",
  "skill",
  "effortPoints",
  "body",
];

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-4 text-red-300"
    >
      <AlertCircle
        aria-hidden="true"
        size={12}
        className="mt-0.5 shrink-0"
      />
      <span>{message}</span>
    </p>
  );
}

export function RequestForm({ open, onClose, onCreate }: RequestFormProps) {
  const prefersReducedMotion = useReducedMotion();
  const idPrefix = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const headingId = `${idPrefix}-heading`;
  const descriptionId = `${idPrefix}-description`;
  const titleId = `${idPrefix}-title`;
  const titleHintId = `${idPrefix}-title-hint`;
  const titleErrorId = `${idPrefix}-title-error`;
  const priorityLabelId = `${idPrefix}-priority-label`;
  const priorityErrorId = `${idPrefix}-priority-error`;
  const skillLabelId = `${idPrefix}-skill-label`;
  const skillErrorId = `${idPrefix}-skill-error`;
  const effortLabelId = `${idPrefix}-effort-label`;
  const effortErrorId = `${idPrefix}-effort-error`;

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>(2);
  const [skill, setSkill] = useState<Skill>("api");
  const [effortPoints, setEffortPoints] = useState<number>(2);
  const [errors, setErrors] = useState<CreateRequestFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function requestClose() {
    if (!isSubmitting) {
      setFormError(null);
      setErrors({});
      onClose();
    }
  }

  useDialogFocusTrap(open, panelRef, requestClose, {
    canClose: !isSubmitting,
    initialFocusRef: titleInputRef,
  });

  function clearFieldError(field: CreateRequestField) {
    setErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }

      const next = { ...previous };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setFormError(null);

    const validation = validateCreateRequestInput({
      title,
      priority,
      skill,
      effortPoints,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        validation.errors.body ??
          "Check the highlighted fields before dropping the request into the queue.",
      );

      if (validation.errors.title) {
        titleInputRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await onCreate(validation.data);
      setTitle("");
      setPriority(2);
      setSkill("api");
      setEffortPoints(2);
      setErrors({});
      setFormError(null);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);

        if (error.fields) {
          const mappedErrors: CreateRequestFieldErrors = {};
          for (const field of ERROR_FIELDS) {
            const message = error.fields[field];
            if (message) {
              mappedErrors[field] = message;
            }
          }
          setErrors(mappedErrors);
          if (mappedErrors.title) {
            titleInputRef.current?.focus();
          }
        }
      } else {
        setFormError(
          "The request could not be created. Please try again.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const trimmedTitleLength = title.trim().length;
  const titleLengthInvalid =
    trimmedTitleLength > 0 &&
    (trimmedTitleLength < 3 || trimmedTitleLength > 120);
  const overlayDuration = prefersReducedMotion ? 0.01 : 0.2;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="request-form-modal"
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: overlayDuration }}
        >
          <div
            aria-hidden="true"
            onClick={requestClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 28, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.985 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : {
                    type: "spring",
                    stiffness: 380,
                    damping: 34,
                    mass: 0.85,
                  }
            }
            className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-white/[0.09] bg-[#151515] shadow-[0_44px_120px_-32px_rgba(0,0,0,0.95)] outline-none sm:max-h-[90dvh] sm:rounded-2xl"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-crimson/70 to-transparent"
            />

            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-crimson/30 bg-crimson/10 text-red-200">
                  <FolderPlus
                    aria-hidden="true"
                    size={18}
                    strokeWidth={1.8}
                  />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-red-300">
                    Queue intake
                  </p>
                  <h2
                    id={headingId}
                    className="mt-1 text-base font-semibold tracking-tight text-white sm:text-lg"
                  >
                    Drop a new request
                  </h2>
                  <p
                    id={descriptionId}
                    className="mt-1 text-xs leading-5 text-zinc-400"
                  >
                    Add the request details below. It arrives in Incoming as
                    unassigned until you run assignment.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={requestClose}
                disabled={isSubmitting}
                aria-label="Close request form"
                className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X aria-hidden="true" size={16} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isSubmitting}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                <fieldset
                  disabled={isSubmitting}
                  className="m-0 min-w-0 space-y-5 border-0 p-0"
                >
                  <div>
                    <div className="flex items-end justify-between gap-3">
                      <label
                        htmlFor={titleId}
                        className="text-xs font-semibold text-zinc-200"
                      >
                        Request title
                      </label>
                      <span
                        id={titleHintId}
                        className={cn(
                          "font-mono text-[10px]",
                          titleLengthInvalid
                            ? "text-red-300"
                            : "text-zinc-500",
                        )}
                      >
                        {trimmedTitleLength}/120
                      </span>
                    </div>
                    <input
                      ref={titleInputRef}
                      id={titleId}
                      name="title"
                      type="text"
                      value={title}
                      onChange={(event) => {
                        setTitle(event.target.value);
                        clearFieldError("title");
                      }}
                      placeholder="e.g. Add rate limiting to the public API"
                      autoComplete="off"
                      aria-invalid={Boolean(errors.title)}
                      aria-describedby={
                        errors.title
                          ? `${titleHintId} ${titleErrorId}`
                          : titleHintId
                      }
                      className={cn(
                        "mt-2 h-12 w-full rounded-xl border bg-[#090909]/80 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors focus:outline-none focus:ring-2",
                        errors.title
                          ? "border-red-400/60 focus:border-red-400/70 focus:ring-red-500/20"
                          : "border-white/[0.08] hover:border-white/[0.14] focus:border-crimson/55 focus:ring-crimson/20",
                      )}
                    />
                    <FieldError
                      id={titleErrorId}
                      message={errors.title}
                    />
                    <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">
                      Use 3–120 characters. Leading and trailing spaces are
                      trimmed.
                    </p>
                  </div>

                  <div>
                    <p
                      id={priorityLabelId}
                      className="text-xs font-semibold text-zinc-200"
                    >
                      Priority
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby={priorityLabelId}
                      aria-describedby={
                        errors.priority ? priorityErrorId : undefined
                      }
                      className="mt-2 grid grid-cols-3 gap-2"
                    >
                      {PRIORITIES.map((value) => {
                        const meta = PRIORITY_META[value];
                        const selected = priority === value;

                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`${meta.short} ${meta.label}`}
                            onClick={() => {
                              setPriority(value);
                              clearFieldError("priority");
                            }}
                            className={cn(
                              "flex min-h-[68px] flex-col items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 sm:p-3",
                              selected
                                ? "border-crimson/65 bg-crimson/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                                : "border-white/[0.07] bg-[#202020]/65 hover:border-white/[0.15] hover:bg-[#202020]",
                            )}
                          >
                            <span className="flex w-full items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "inline-flex h-6 min-w-7 items-center justify-center rounded-md px-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]",
                                  selected
                                    ? "bg-crimson text-white"
                                    : "bg-[#151515] text-zinc-400",
                                )}
                              >
                                {meta.short}
                              </span>
                              <span
                                className={cn(
                                  "flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                                  selected
                                    ? "border-crimson bg-crimson text-white"
                                    : "border-white/15 text-transparent",
                                )}
                              >
                                <Check
                                  aria-hidden="true"
                                  size={10}
                                  strokeWidth={3}
                                />
                              </span>
                            </span>
                            <span
                              className={cn(
                                "block text-[13px] font-semibold",
                                selected ? "text-white" : "text-zinc-200",
                              )}
                            >
                              {meta.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <FieldError
                      id={priorityErrorId}
                      message={errors.priority}
                    />
                  </div>

                  <div>
                    <p
                      id={skillLabelId}
                      className="text-xs font-semibold text-zinc-200"
                    >
                      Required skill
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby={skillLabelId}
                      aria-describedby={
                        errors.skill ? skillErrorId : undefined
                      }
                      className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
                    >
                      {SKILL_OPTIONS.map((option) => {
                        const selected = skill === option.value;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              setSkill(option.value);
                              clearFieldError("skill");
                            }}
                            className={cn(
                              "flex min-h-[66px] flex-col items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 sm:p-3",
                              selected
                                ? "border-crimson/65 bg-crimson/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                                : "border-white/[0.07] bg-[#202020]/65 hover:border-white/[0.15] hover:bg-[#202020]",
                            )}
                          >
                            <span className="flex w-full items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "text-[13px] font-semibold",
                                  selected ? "text-white" : "text-zinc-200",
                                )}
                              >
                                {option.label}
                              </span>
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                                  selected
                                    ? "border-crimson bg-crimson text-white"
                                    : "border-white/15 text-transparent",
                                )}
                              >
                                <Check
                                  aria-hidden="true"
                                  size={10}
                                  strokeWidth={3}
                                />
                              </span>
                            </span>
                            <span className="block text-[10px] leading-4 text-zinc-500">
                              {option.hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <FieldError
                      id={skillErrorId}
                      message={errors.skill}
                    />
                  </div>

                  <div>
                    <div className="flex items-end justify-between gap-3">
                      <p
                        id={effortLabelId}
                        className="text-xs font-semibold text-zinc-200"
                      >
                        Effort points
                      </p>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {effortPoints}{" "}
                        {effortPoints === 1 ? "pt" : "pts"} selected
                      </span>
                    </div>
                    <div
                      role="radiogroup"
                      aria-labelledby={effortLabelId}
                      aria-describedby={
                        errors.effortPoints ? effortErrorId : undefined
                      }
                      className="mt-2 grid grid-cols-5 gap-2"
                    >
                      {EFFORT_OPTIONS.map((points) => {
                        const selected = effortPoints === points;

                        return (
                          <button
                            key={points}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`${points} effort ${
                              points === 1 ? "point" : "points"
                            }`}
                            onClick={() => {
                              setEffortPoints(points);
                              clearFieldError("effortPoints");
                            }}
                            className={cn(
                              "flex min-h-11 items-center justify-center rounded-xl border font-mono text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60",
                              selected
                                ? "border-crimson bg-crimson text-white shadow-[0_10px_24px_-14px_rgba(220,38,38,0.95)]"
                                : "border-white/[0.07] bg-[#202020]/65 text-zinc-300 hover:border-white/[0.15] hover:bg-[#202020]",
                            )}
                          >
                            {points}
                          </button>
                        );
                      })}
                    </div>
                    <FieldError
                      id={effortErrorId}
                      message={errors.effortPoints}
                    />
                    <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">
                      1 is light, 5 is heavy. This is how much agent capacity
                      the request will consume.
                    </p>
                  </div>
                </fieldset>

                {formError ? (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-crimson/45 bg-crimson/[0.1] px-3.5 py-3"
                  >
                    <AlertTriangle
                      aria-hidden="true"
                      size={14}
                      className="mt-0.5 shrink-0 text-red-200"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-red-50">
                        Request not created
                      </p>
                      <p className="mt-0.5 text-[11px] leading-5 text-red-100/70">
                        {formError}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-white/[0.07] bg-[#111111]/50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-[10px] leading-4 text-zinc-500">
                  The server assigns the ID and UTC timestamp. New requests
                  start unassigned.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={requestClose}
                    disabled={isSubmitting}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-white/[0.09] px-4 text-sm font-medium text-zinc-300 transition-colors hover:border-white/[0.16] hover:bg-white/[0.04] hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/60 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-crimson px-4 text-sm font-semibold text-white shadow-[0_16px_36px_-18px_rgba(220,38,38,0.95)] transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#151515] disabled:cursor-not-allowed disabled:opacity-65 sm:flex-none"
                  >
                    {isSubmitting ? (
                      <LoaderCircle
                        aria-hidden="true"
                        size={15}
                        className="motion-safe:animate-spin"
                      />
                    ) : (
                      <Plus aria-hidden="true" size={16} strokeWidth={2.2} />
                    )}
                    {isSubmitting ? "Dropping into queue…" : "Drop into queue"}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
