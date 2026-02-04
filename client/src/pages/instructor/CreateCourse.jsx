import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaSave } from 'react-icons/fa';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const CreateCourse = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        shortDescription: '',
        category: 'Web Development',
        level: 'Beginner',
        language: 'English',
        thumbnail: 'https://via.placeholder.com/800x450?text=Course+Thumbnail',
    });

    const [thumbnailFile, setThumbnailFile] = useState(null);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleThumbnailChange = (e) => {
        if (e.target.files[0]) {
            setThumbnailFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Create Course
            const response = await axios.post(
                `${import.meta.env.VITE_API_URL}/api/courses`,
                formData,
                { withCredentials: true }
            );

            if (response.data.success) {
                const courseId = response.data.data._id;

                // 2. Upload Thumbnail (if selected)
                if (thumbnailFile) {
                    const uploadToast = toast.loading('Uploading thumbnail...');
                    try {
                        const formData = new FormData();
                        formData.append('thumbnail', thumbnailFile);
                        await axios.post(
                            `${import.meta.env.VITE_API_URL}/api/courses/${courseId}/thumbnail`,
                            formData,
                            {
                                headers: { 'Content-Type': 'multipart/form-data' },
                                withCredentials: true
                            }
                        );
                        toast.success('Thumbnail uploaded!', { id: uploadToast });
                    } catch (uploadError) {
                        console.error('Thumbnail upload error:', uploadError);
                        toast.error('Failed to upload thumbnail', { id: uploadToast });
                    }
                }

                toast.success('Course created successfully!');
                navigate(`/instructor/course/${courseId}`);
            }
        } catch (error) {
            console.error('Create course error:', error);
            toast.error(error.response?.data?.message || 'Failed to create course');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center space-x-4 mb-6">
                <Button variant="ghost" onClick={() => navigate('/instructor/dashboard')}>
                    <FaArrowLeft />
                </Button>
                <h1 className="text-3xl font-bold">Create New Course</h1>
            </div>

            <Card className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <Input
                        label="Course Title"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="e.g., Complete Web Development Bootcamp"
                        required
                    />

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Short Description</label>
                        <textarea
                            name="shortDescription"
                            value={formData.shortDescription}
                            onChange={handleChange}
                            rows="2"
                            className="input"
                            placeholder="Brief summary of the course (max 300 chars)"
                            maxLength={300}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Detailed Description</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="6"
                            className="input"
                            placeholder="What will students learn in this course?"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                className="input"
                            >
                                <option value="Web Development">Web Development</option>
                                <option value="Mobile Development">Mobile Development</option>
                                <option value="Data Science">Data Science</option>
                                <option value="Machine Learning">Machine Learning</option>
                                <option value="Design">Design</option>
                                <option value="Business">Business</option>
                                <option value="Marketing">Marketing</option>
                                <option value="Photography">Photography</option>
                                <option value="Music">Music</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Level</label>
                            <select
                                name="level"
                                value={formData.level}
                                onChange={handleChange}
                                className="input"
                            >
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Advanced">Advanced</option>
                            </select>
                        </div>


                        <Input
                            label="Language"
                            name="language"
                            value={formData.language}
                            onChange={handleChange}
                            placeholder="English"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Course Thumbnail</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleThumbnailChange}
                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-black hover:file:bg-primary-600 cursor-pointer"
                        />
                        <p className="text-xs text-gray-500 mt-1">Recommended size: 800x450 (16:9)</p>
                    </div>

                    <div className="flex justify-end pt-6 border-t border-gray-100">
                        <Button
                            type="button"
                            variant="ghost"
                            className="mr-4"
                            onClick={() => navigate('/instructor/dashboard')}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" variant="primary" loading={loading}>
                            <FaSave className="mr-2" />
                            Create Course
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};

export default CreateCourse;
