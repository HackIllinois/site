import { useEffect, useState, useCallback } from "react";
import * as Yup from "yup";
import { RegistrationApplicationDraftBody } from "@/util/types";
import { page_slugs, steps } from "../constants/registration";

const slugToIndex = (slug?: string) => {
    const i = page_slugs.indexOf((slug as any) ?? "");
    return i >= 0 ? i : 0;
};
const indexToSlug = (i: number) =>
    page_slugs[Math.max(0, Math.min(i, page_slugs.length - 1))];

export function useRegistrationSteps(
    validationSchemas: Yup.ObjectSchema<any, any, any, any>[],
    submitted: boolean
) {
    const [maxStep, setMaxStep] = useState(0);
    const [currentStep, setCurrentStep] = useState(0);

    useEffect(() => {
        const syncHash = () => {
            const requested = slugToIndex(window.location.hash.slice(1));
            const allowed = submitted
                ? steps.length - 1
                : Math.min(requested, maxStep, steps.length - 2);
            setCurrentStep(allowed);
            window.history.replaceState(
                window.history.state,
                "",
                `#${indexToSlug(allowed)}`
            );
        };
        window.addEventListener("hashchange", syncHash);
        return () => window.removeEventListener("hashchange", syncHash);
    }, [submitted, maxStep]);

    useEffect(() => {
        window.history.replaceState(
            window.history.state,
            "",
            `#${indexToSlug(currentStep)}`
        );
    }, [currentStep]);

    useEffect(() => {
        setMaxStep(Math.max(maxStep, currentStep));
    }, [currentStep, maxStep]);

    const handleNext = useCallback(
        async (
            values: RegistrationApplicationDraftBody,
            setTouched: (t: any) => Promise<unknown> | void
        ) => {
            const currentSchema = validationSchemas[currentStep];

            try {
                await currentSchema.validate(values, { abortEarly: false });
                if (currentStep < steps.length - 1) {
                    setCurrentStep(prev => prev + 1);
                    window.scrollTo(0, 0);
                }
                return true;
            } catch (error) {
                if (error instanceof Yup.ValidationError) {
                    const touchedFields: any = {};
                    error.inner.forEach(err => {
                        if (err.path) touchedFields[err.path] = true;
                    });
                    setTouched(touchedFields);
                }
                return false;
            }
        },
        [currentStep, validationSchemas]
    );

    const handleGoToStep = async (
        values: RegistrationApplicationDraftBody,
        step: number,
        setTouched: (t: any) => Promise<unknown> | void
    ) => {
        if (currentStep === page_slugs.length - 1) {
            // Already at the confirmation page; can't navigate anymore.
            return false;
        }
        if (step === currentStep) {
            console.error("Already on step", step);
            return false;
        }
        if (step > maxStep) {
            console.error(
                "Cannot go to step",
                step,
                "as it exceeds maxStep",
                maxStep
            );
            return false;
        }
        if (step > currentStep) {
            const currentSchema = validationSchemas[currentStep];

            try {
                await currentSchema.validate(values, { abortEarly: false });
                if (currentStep < steps.length - 1) {
                    setCurrentStep(prev => prev + 1);
                    window.scrollTo(0, 0);
                }
                return true;
            } catch (error) {
                if (error instanceof Yup.ValidationError) {
                    const touchedFields: any = {};
                    error.inner.forEach(err => {
                        if (err.path) touchedFields[err.path] = true;
                    });
                    await setTouched(touchedFields);
                }
                throw error;
            }
        }

        setCurrentStep(step);
        window.scrollTo(0, 0);
        return true;
    };

    const handleBack = useCallback(() => {
        setCurrentStep(prev => {
            const next = prev - 1;
            if (next < 0) return 0;
            window.scrollTo(0, 0);
            return next;
        });
    }, []);

    const skipToStep = useCallback((step: number) => {
        setCurrentStep(() => {
            const next = step;
            if (next < 0) return 0;
            if (next >= steps.length) return steps.length - 1;
            window.scrollTo(0, 0);
            return next;
        });
    }, []);

    const isLastStep = currentStep === steps.length - 1;

    return {
        maxStep,
        currentStep,
        setCurrentStep,
        handleGoToStep,
        handleNext,
        handleBack,
        skipToStep,
        isLastStep
    };
}
