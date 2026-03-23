import { useState } from 'react';
import { FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';

const ContactPage = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: '',
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Handle form submission
        alert('Thank you for your message! We will get back to you soon.');
        setFormData({ name: '', email: '', subject: '', message: '' });
    };

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="section bg-gradient-to-br from-black via-gray-900 to-black text-white">
                <div className="container-custom">
                    <div className="max-w-4xl mx-auto text-center">
                        <h1 className="text-5xl md:text-6xl font-display font-bold mb-6">
                            Contact <span className="text-primary">Us</span>
                        </h1>
                        <p className="text-xl text-gray-300">
                            Have questions? We&apos;d love to hear from you. Send us a message and we&apos;ll respond as soon as possible.
                        </p>
                    </div>
                </div>
            </section>

            {/* Contact Form & Info Section */}
            <section className="section">
                <div className="container-custom">
                    <div className="grid md:grid-cols-2 gap-12">
                        {/* Contact Form */}
                        <div>
                            <h2 className="text-3xl font-display font-bold mb-6">Send us a Message</h2>
                            <Card className="p-8">
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <Input
                                        label="Your Name"
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Enter your name"
                                        required
                                    />

                                    <Input
                                        label="Email Address"
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="your.email@example.com"
                                        required
                                    />

                                    <Input
                                        label="Subject"
                                        type="text"
                                        name="subject"
                                        value={formData.subject}
                                        onChange={handleChange}
                                        placeholder="What is this about?"
                                        required
                                    />

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Message
                                        </label>
                                        <textarea
                                            name="message"
                                            value={formData.message}
                                            onChange={handleChange}
                                            rows="5"
                                            className="input"
                                            placeholder="Tell us more..."
                                            required
                                        />
                                    </div>

                                    <Button type="submit" variant="primary" className="w-full">
                                        Send Message
                                    </Button>
                                </form>
                            </Card>
                        </div>

                        {/* Contact Information */}
                        <div>
                            <h2 className="text-3xl font-display font-bold mb-6">Get in Touch</h2>
                            <div className="space-y-6">
                                <Card className="p-6">
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                            <FaEnvelope className="text-black text-xl" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-1">Email</h3>
                                            <a
                                                href="mailto:sthwkacharya@gmail.com"
                                                className="text-primary hover:underline"
                                            >
                                                sthwkacharya@gmail.com
                                            </a>
                                            <p className="text-sm text-gray-600 mt-1">
                                                We&apos;ll respond within 24 hours
                                            </p>
                                        </div>
                                    </div>
                                </Card>

                                <Card className="p-6">
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                            <FaPhone className="text-black text-xl" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-1">Phone</h3>
                                            <a
                                                href="tel:+917625021702"
                                                className="text-primary hover:underline"
                                            >
                                                +91 7625021702
                                            </a>
                                            <p className="text-sm text-gray-600 mt-1">
                                                Mon-Fri from 9am to 6pm IST
                                            </p>
                                        </div>
                                    </div>
                                </Card>

                                <Card className="p-6">
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                            <FaMapMarkerAlt className="text-black text-xl" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-1">Location</h3>
                                            <p className="text-gray-700">Karnataka, India</p>
                                            <p className="text-sm text-gray-600 mt-1">
                                                Serving learners worldwide
                                            </p>
                                        </div>
                                    </div>
                                </Card>
                            </div>

                            {/* Additional Info */}
                            <Card className="p-6 mt-6 bg-primary">
                                <h3 className="font-bold text-lg mb-2 text-black">Office Hours</h3>
                                <div className="space-y-1 text-black">
                                    <p>Monday - Friday: 9:00 AM - 6:00 PM IST</p>
                                    <p>Saturday: 10:00 AM - 4:00 PM IST</p>
                                    <p>Sunday: Closed</p>
                                </div>
                            </Card>
                        </div>
                    </div>
                </div>
            </section>

            {/* FAQ Section */}
            <section className="section bg-gray-50">
                <div className="container-custom">
                    <div className="max-w-4xl mx-auto">
                        <h2 className="text-3xl font-display font-bold text-center mb-12">
                            Frequently Asked Questions
                        </h2>
                        <div className="space-y-4">
                            <Card className="p-6">
                                <h3 className="font-bold text-lg mb-2">How quickly will I receive a response?</h3>
                                <p className="text-gray-600">
                                    We typically respond to all inquiries within 24 hours during business days.
                                </p>
                            </Card>

                            <Card className="p-6">
                                <h3 className="font-bold text-lg mb-2">Can I schedule a call?</h3>
                                <p className="text-gray-600">
                                    Yes! Send us an email with your preferred time and we&apos;ll arrange a call.
                                </p>
                            </Card>

                            <Card className="p-6">
                                <h3 className="font-bold text-lg mb-2">Do you offer technical support?</h3>
                                <p className="text-gray-600">
                                    Absolutely! We provide full technical support for all our users. Contact us anytime.
                                </p>
                            </Card>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default ContactPage;
