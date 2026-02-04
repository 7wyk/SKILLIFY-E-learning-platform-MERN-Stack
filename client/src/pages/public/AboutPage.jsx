import { FaEnvelope, FaPhone, FaMapMarkerAlt, FaLinkedin, FaGithub } from 'react-icons/fa';
import Card from '../../components/ui/Card';

const AboutPage = () => {
    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="section bg-gradient-to-br from-black via-gray-900 to-black text-white">
                <div className="container-custom">
                    <div className="max-w-4xl mx-auto text-center">
                        <h1 className="text-5xl md:text-6xl font-display font-bold mb-6">
                            About <span className="text-primary">Skillify</span>
                        </h1>
                        <p className="text-xl text-gray-300 leading-relaxed">
                            Empowering learners worldwide with cutting-edge technology and innovative educational solutions
                        </p>
                    </div>
                </div>
            </section>

            {/* Mission Section */}
            <section className="section">
                <div className="container-custom">
                    <div className="max-w-4xl mx-auto">
                        <h2 className="text-4xl font-display font-bold text-center mb-8">Our Mission</h2>
                        <Card className="p-8">
                            <p className="text-lg text-gray-700 leading-relaxed mb-6">
                                Skillify is dedicated to revolutionizing online education by combining the power of
                                <span className="font-semibold text-primary"> web development</span> and
                                <span className="font-semibold text-primary"> artificial intelligence</span> to create
                                innovative, real-world learning experiences.
                            </p>
                            <p className="text-lg text-gray-700 leading-relaxed">
                                We aspire to build a dynamic platform where learners can access scalable full-stack solutions
                                and AI-powered educational systems with a focus on performance, usability, and automation.
                                Our goal is to make quality education accessible to everyone, everywhere.
                            </p>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Values Section */}
            <section className="section bg-gray-50">
                <div className="container-custom">
                    <h2 className="text-4xl font-display font-bold text-center mb-12">Our Core Values</h2>
                    <div className="grid md:grid-cols-3 gap-8">
                        <Card className="text-center p-8">
                            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                                <span className="text-3xl">🚀</span>
                            </div>
                            <h3 className="text-xl font-bold mb-3">Innovation</h3>
                            <p className="text-gray-600">
                                Leveraging cutting-edge AI and modern web technologies to deliver exceptional learning experiences
                            </p>
                        </Card>

                        <Card className="text-center p-8">
                            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                                <span className="text-3xl">⚡</span>
                            </div>
                            <h3 className="text-xl font-bold mb-3">Performance</h3>
                            <p className="text-gray-600">
                                Building scalable, high-performance systems that ensure smooth and efficient learning
                            </p>
                        </Card>

                        <Card className="text-center p-8">
                            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                                <span className="text-3xl">🎯</span>
                            </div>
                            <h3 className="text-xl font-bold mb-3">Usability</h3>
                            <p className="text-gray-600">
                                Designing intuitive interfaces that make learning accessible and enjoyable for everyone
                            </p>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Technology Stack */}
            <section className="section">
                <div className="container-custom">
                    <div className="max-w-4xl mx-auto">
                        <h2 className="text-4xl font-display font-bold text-center mb-8">Built with Modern Technology</h2>
                        <Card className="p-8">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h3 className="text-xl font-bold mb-4 text-primary">Frontend</h3>
                                    <ul className="space-y-2 text-gray-700">
                                        <li>• React.js with Vite</li>
                                        <li>• Tailwind CSS</li>
                                        <li>• Chart.js for Analytics</li>
                                        <li>• Socket.IO for Real-time Features</li>
                                    </ul>
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold mb-4 text-primary">Backend</h3>
                                    <ul className="space-y-2 text-gray-700">
                                        <li>• Node.js & Express</li>
                                        <li>• MongoDB & Mongoose</li>
                                        <li>• JWT Authentication</li>
                                        <li>• Gemini AI Integration</li>
                                    </ul>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Contact Section */}
            <section className="section bg-gradient-to-br from-primary via-primary-400 to-primary-600">
                <div className="container-custom">
                    <div className="max-w-4xl mx-auto">
                        <h2 className="text-4xl font-display font-bold text-center mb-12 text-black">Get in Touch</h2>
                        <div className="grid md:grid-cols-2 gap-8">
                            <Card className="p-8">
                                <h3 className="text-2xl font-bold mb-6">Contact Information</h3>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                                            <FaEnvelope className="text-black text-xl" />
                                        </div>
                                        <div>
                                            <p className="font-semibold">Email</p>
                                            <a href="mailto:sthwkacharya@gmail.com" className="text-primary hover:underline">
                                                sthwkacharya@gmail.com
                                            </a>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                                            <FaPhone className="text-black text-xl" />
                                        </div>
                                        <div>
                                            <p className="font-semibold">Phone</p>
                                            <a href="tel:+917625021702" className="text-primary hover:underline">
                                                +91 7625021702
                                            </a>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                                            <FaMapMarkerAlt className="text-black text-xl" />
                                        </div>
                                        <div>
                                            <p className="font-semibold">Location</p>
                                            <p className="text-gray-600">Karnataka, India</p>
                                        </div>
                                    </div>
                                </div>
                            </Card>

                            <Card className="p-8">
                                <h3 className="text-2xl font-bold mb-6">About the Developer</h3>
                                <p className="text-gray-700 leading-relaxed mb-6">
                                    <span className="font-bold text-primary text-xl">Sathwik</span> is a passionate full-stack
                                    developer and AI enthusiast dedicated to building innovative, scalable web applications
                                    that solve real-world problems.
                                </p>
                                <p className="text-gray-700 leading-relaxed mb-6">
                                    Specializing in creating high-performance systems with modern technologies, combining
                                    expertise in web development and artificial intelligence to deliver exceptional user experiences.
                                </p>
                                <div className="flex gap-4">
                                    <a
                                        href="https://linkedin.com"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-12 h-12 bg-primary rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                                    >
                                        <FaLinkedin className="text-black text-xl" />
                                    </a>
                                    <a
                                        href="https://github.com"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-12 h-12 bg-primary rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                                    >
                                        <FaGithub className="text-black text-xl" />
                                    </a>
                                </div>
                            </Card>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AboutPage;
