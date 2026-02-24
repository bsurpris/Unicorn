import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function CreateMarketPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        startup_name: '',
        question: '',
        description: '',
        category: 'IPO',
        industry: 'Tech',
        resolution_date: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (!user?.is_admin) {
        return (
            <main className="main-content">
                <div className="empty-state">
                    <div className="icon">🔒</div>
                    <h3>Admin access required</h3>
                    <p>Only admins can create new markets</p>
                </div>
            </main>
        );
    }

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const market = await api.createMarket(form);
            navigate(`/markets/${market.id}`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="main-content">
            <div className="page-header fade-in-up">
                <h1>➕ Create Market</h1>
                <p>Add a new startup prediction market</p>
            </div>

            <div className="create-market-form fade-in-up stagger-1">
                {error && <div className="error-message">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="startup_name">Startup Name</label>
                            <input
                                id="startup_name"
                                name="startup_name"
                                className="form-input"
                                type="text"
                                placeholder="e.g., Stripe"
                                value={form.startup_name}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="industry">Industry</label>
                            <select
                                id="industry"
                                name="industry"
                                className="form-input"
                                value={form.industry}
                                onChange={handleChange}
                            >
                                <option value="Tech">Tech</option>
                                <option value="Fintech">Fintech</option>
                                <option value="AI/ML">AI/ML</option>
                                <option value="Aerospace">Aerospace</option>
                                <option value="Healthcare">Healthcare</option>
                                <option value="E-commerce">E-commerce</option>
                                <option value="Social">Social</option>
                                <option value="Data/Cloud">Data/Cloud</option>
                                <option value="Design">Design</option>
                                <option value="Crypto">Crypto</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="question">Question</label>
                        <input
                            id="question"
                            name="question"
                            className="form-input"
                            type="text"
                            placeholder="e.g., Will Stripe IPO by end of 2027?"
                            value={form.question}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            className="form-input"
                            rows="3"
                            placeholder="Provide context about this market..."
                            value={form.description}
                            onChange={handleChange}
                            style={{ resize: 'vertical' }}
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="category">Category</label>
                            <select
                                id="category"
                                name="category"
                                className="form-input"
                                value={form.category}
                                onChange={handleChange}
                            >
                                <option value="IPO">IPO</option>
                                <option value="Acquisition">Acquisition</option>
                                <option value="Shutdown">Shutdown</option>
                                <option value="General">General</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label htmlFor="resolution_date">Resolution Date</label>
                            <input
                                id="resolution_date"
                                name="resolution_date"
                                className="form-input"
                                type="date"
                                value={form.resolution_date}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }} disabled={loading}>
                        {loading ? 'Creating...' : 'Create Market'}
                    </button>
                </form>
            </div>
        </main>
    );
}
