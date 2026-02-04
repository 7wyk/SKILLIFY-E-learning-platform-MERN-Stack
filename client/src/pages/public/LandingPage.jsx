import { Link } from 'react-router-dom';
import { FaPlay, FaBook, FaUsers, FaCertificate, FaChartLine, FaStar } from 'react-icons/fa';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';

const LandingPage = () => {
    const features = [
        {
            icon: <FaBook className="w-8 h-8" />,
            title: 'Expert-Led Courses',
            description: 'Learn from industry professionals with real-world experience and proven track records.',
        },
        {
            icon: <FaChartLine className="w-8 h-8" />,
            title: 'Track Your Progress',
            description: 'Monitor your learning journey with detailed analytics and progress tracking.',
        },
        {
            icon: <FaUsers className="w-8 h-8" />,
            title: 'Interactive Learning',
            description: 'Engage with instructors and peers through discussions and live sessions.',
        },
        {
            icon: <FaPlay className="w-8 h-8" />,
            title: 'Flexible Learning',
            description: 'Learn at your own pace with on-demand video lessons and resources.',
        },
        {
            icon: <FaStar className="w-8 h-8" />,
            title: 'Stay Challenged',
            description: 'Test your knowledge with AI-powered quizzes and practical assignments.',
        },
    ];

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="section bg-gradient-to-br from-white via-gray-50 to-primary-50 bg-pattern">
                <div className="container-custom">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div className="animate-fade-in">
                            <h1 className="hero-title mb-6">
                                Empower your <span className="text-gradient">learning journey</span>
                            </h1>
                            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                                Join thousands of learners worldwide and unlock your potential with our expert-led courses,
                                interactive quizzes, and personalized learning paths.
                            </p>
                            <div className="flex flex-wrap gap-4">
                                <Link to="/signup">
                                    <Button variant="primary" size="lg">
                                        Get Started
                                    </Button>
                                </Link>
                                <Link to="/courses">
                                    <Button variant="outline" size="lg">
                                        Browse Courses
                                    </Button>
                                </Link>
                            </div>
                        </div>
                        <div className="relative animate-slide-up">
                            <div className="bg-white rounded-2xl shadow-2xl p-8 border-4 border-primary">
                                <img
                                    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&h=400&fit=crop"
                                    alt="Students learning"
                                    className="rounded-lg w-full"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Why Choose Us Section */}
            <section className="section">
                <div className="container-custom">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div>
                            <img
                                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&h=400&fit=crop"
                                alt="Learning together"
                                className="rounded-2xl shadow-xl"
                            />
                        </div>
                        <div>
                            <h2 className="text-4xl font-display font-bold mb-6">
                                Why we are best from others?
                            </h2>
                            <p className="text-gray-600 mb-8">
                                We combine cutting-edge technology with expert instruction to deliver an unparalleled
                                learning experience tailored to your goals.
                            </p>
                            <div className="space-y-4">
                                {[
                                    'World-class instructors',
                                    'Flexible and self-paced',
                                    'Best in-class curricula',
                                    'AI-Powered Quizzes',
                                ].map((item, index) => (
                                    <div key={index} className="flex items-center gap-3">
                                        <div className="w-6 h-6 bg-primary rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-4 h-4 text-black" fill="currentColor" viewBox="0 0 20 20">
                                                <path
                                                    fillRule="evenodd"
                                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                    clipRule="evenodd"
                                                />
                                            </svg>
                                        </div>
                                        <span className="text-gray-700 font-medium">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="section bg-black text-white">
                <div className="container-custom">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-display font-bold mb-4">Our features special for you</h2>
                        <p className="text-gray-400 max-w-2xl mx-auto">
                            Everything you need to succeed in your learning journey, all in one platform
                        </p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((feature, index) => (
                            <Card
                                key={index}
                                className={`${index === 1 || index === 3 ? 'bg-primary text-black' : 'bg-white text-black'
                                    } p-6 hover:scale-105 transition-transform`}
                            >
                                <div className={`${index === 1 || index === 3 ? 'text-black' : 'text-primary'} mb-4`}>
                                    {feature.icon}
                                </div>
                                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                                <p className={`${index === 1 || index === 3 ? 'text-gray-800' : 'text-gray-600'}`}>
                                    {feature.description}
                                </p>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="section bg-gradient-to-br from-primary via-primary-400 to-primary-600 relative overflow-hidden">
                <div className="absolute inset-0 bg-pattern opacity-10"></div>
                <div className="container-custom relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <h2 className="text-4xl md:text-5xl font-display font-bold text-black mb-6">
                            Membership that brings people together
                        </h2>
                        <p className="text-lg text-gray-800 mb-8">
                            Join our community of learners and start your journey to success today
                        </p>
                        <div className="flex justify-center gap-4">
                            <input
                                type="email"
                                placeholder="Enter your email"
                                className="px-6 py-3 rounded-lg w-full max-w-md focus:outline-none focus:ring-2 focus:ring-black"
                            />
                            <Button variant="secondary" size="lg">
                                Join now
                            </Button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default LandingPage;
