"use client";

import { useEffect, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function Contact() {
    const [formData, setFormData] = useState({
        name: "",
        mobile: "",
        email: "",
        message: "",
    });

    const [submitted, setSubmitted] = useState(false);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const reset = () => {
        setFormData({
            name: "",
            mobile: "",
            email: "",
            message: "",
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        fetch("https://formsubmit.co/ajax/bhainirav772@gmail.com", {
            method: "POST",
            headers: { "Content-type": "application/json" },
            body: JSON.stringify(formData),
        })
            .then((res) => res.json())
            .then((data) => {
                setSubmitted(data.success);
                reset();
            })
            .catch((err) => console.log(err.message));
    };

    useEffect(() => {
        if (submitted) {
            const timer = setTimeout(() => setSubmitted(false), 10000);
            return () => clearTimeout(timer);
        }
    }, [submitted]);

    return (
        <>
            <section id="contact" className="xl:px-0 px-5 scroll-mt-16">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="border-x p-8 lg:p-12">
                        <div className="pb-4 sm:pb-10 lg:pb-20">
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-medium text-foreground">
                                <span className="bg-[linear-gradient(90deg,var(--foreground)_-20%,var(--theme-primary)_94.54%,#FFFFFF_104.51%)] bg-clip-text text-transparent">
                                    Get Started
                                </span>
                            </h2>
                        </div>
                        <div className="grid grid-cols-12 lg:gap-10 gap-6">
                            {/* CONTACT INFO */}
                            <div className="col-span-12 lg:col-span-5">
                                <div className="bg-[url(/images/cta-06-bg.webp)] bg-cover bg-center h-full rounded-lg lg:p-10 p-5">
                                    <div className="flex flex-col gap-12">
                                        <div className="flex flex-col gap-2">
                                            <h4 className="text-3xl font-medium text-white">
                                                Contact Us
                                            </h4>
                                            <p className="text-white/90">
                                                Have a question or need help? Let’s talk — we’re just a
                                                message away
                                            </p>
                                        </div>

                                        <div className="flex flex-col gap-8">
                                            <div className="flex gap-6 items-center">
                                                <Phone className="size-6 text-white" />
                                                <a
                                                    href="tel:+1023903101122"
                                                    className="text-white hover:text-white/80"
                                                >
                                                    +1 0239 0310 1122
                                                </a>
                                            </div>

                                            <div className="flex gap-6 items-center">
                                                <Mail className="size-6 text-white" />
                                                <a
                                                    href="mailto:support@atomist.com"
                                                    className="text-white hover:text-white/80"
                                                >
                                                    support@atomist.com
                                                </a>
                                            </div>

                                            <div className="flex gap-6 items-center">
                                                <MapPin className="size-6 text-white" />
                                                <a
                                                    href="https://maps.app.goo.gl/C5PX3Cvfy1nvT8zq9"
                                                    target="_blank"
                                                    className="text-white hover:text-white/80"
                                                >
                                                    Blane Street, Manchester
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* FORM */}
                            <div className="col-span-12 lg:col-span-7">
                                <form onSubmit={handleSubmit} className="space-y-8">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="name"
                                                className="text-sm text-card-foreground capitalize font-normal gap-0.5"
                                            >
                                                Full Name<span className="text-red-500">*</span>
                                            </Label>
                                            <Input
                                                id="name"
                                                name="name"
                                                placeholder="Enter your name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                required
                                                className="rounded-md px-6 py-6 focus:ring-0! focus:ring-offset-0 focus:ring-primary shadow-none"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="mobile"
                                                className="text-sm text-card-foreground capitalize font-normal gap-0.5"
                                            >
                                                Phone number<span className="text-red-500">*</span>
                                            </Label>
                                            <Input
                                                id="mobile"
                                                type="number"
                                                name="mobile"
                                                placeholder="Enter your phone number"
                                                value={formData.mobile}
                                                onChange={handleChange}
                                                required
                                                className="rounded-md px-6 py-6 focus:ring-0! focus:ring-offset-0 focus:ring-primary shadow-none"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="email"
                                            className="text-sm text-card-foreground capitalize font-normal gap-0.5"
                                        >
                                            Email address<span className="text-red-500">*</span>
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            name="email"
                                            placeholder="Enter your email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                            className="rounded-md px-6 py-6 focus:ring-0! focus:ring-offset-0 focus:ring-primary shadow-none"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="message"
                                            className="text-sm text-card-foreground capitalize font-normal gap-0.5"
                                        >
                                            Message<span className="text-red-500">*</span>
                                        </Label>
                                        <Textarea
                                            id="message"
                                            name="message"
                                            placeholder="Write here your message"
                                            value={formData.message}
                                            onChange={handleChange}
                                            required
                                            className="rounded-md px-6 py-4 focus:ring-0! focus:ring-offset-0 focus:ring-primary min-h-[110px] shadow-none"
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        className="cursor-pointer h-12 rounded-full bg-black px-8 text-base font-medium capitalize text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/80"
                                    >
                                        Send message
                                    </Button>

                                    {submitted && (
                                        <p className="text-primary font-medium">
                                            🎉 Great! Your message has been sent successfully. We’ll
                                            reach out soon.
                                        </p>
                                    )}
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
