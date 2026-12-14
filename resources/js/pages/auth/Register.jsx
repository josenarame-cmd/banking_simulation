import React, { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
    Container,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Alert,
    Box,
    Grid,
    CircularProgress
} from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function Register() {
    const { register } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        phone: '',
        address: '',
        date_of_birth: '',
        identification_number: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (formData.password !== formData.password_confirmation) {
            setError(t('auth.passwordsMismatch'));
            return;
        }

        setLoading(true);
        try {
            const user = await register(formData);
            if (user.role === 'admin') navigate('/admin/dashboard');
            else if (user.role === 'officer') navigate('/instructor/dashboard');
            else navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || t('auth.registrationFailed'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container maxWidth="md" sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', py: 4 }}>
            <Card sx={{ width: '100%', p: { xs: 2, md: 4 }, borderRadius: 3 }}>
                <CardContent>
                    <Box textAlign="center" mb={3}>
                        <Box
                            sx={{
                                display: 'inline-flex',
                                p: 1.5,
                                borderRadius: 3,
                                bgcolor: 'primary.main',
                                color: 'white',
                                mb: 1.5
                            }}
                        >
                            <AccountBalanceIcon sx={{ fontSize: 36 }} />
                        </Box>
                        <Typography variant="h5" fontWeight={800}>
                            {t('auth.registerTitle')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {t('auth.registerDescription')}
                        </Typography>
                    </Box>

                    {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

                    <form onSubmit={handleSubmit}>
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.fullName')}
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.emailAddress')}
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.phoneNumber')}
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="+250 788 000 000"
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.identityNumber')}
                                    name="identification_number"
                                    value={formData.identification_number}
                                    onChange={handleChange}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.dateOfBirth')}
                                    type="date"
                                    name="date_of_birth"
                                    value={formData.date_of_birth}
                                    onChange={handleChange}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label={t('auth.address')}
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.passwordMinimum')}
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label={t('auth.confirmPassword')}
                                    type="password"
                                    name="password_confirmation"
                                    value={formData.password_confirmation}
                                    onChange={handleChange}
                                    required
                                />
                            </Grid>
                        </Grid>

                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            size="large"
                            disabled={loading}
                            sx={{ mt: 3, mb: 2, py: 1.3, fontWeight: 700 }}
                        >
                            {loading ? <CircularProgress size={24} color="inherit" /> : t('auth.createAccount')}
                        </Button>
                    </form>

                    <Box textAlign="center" mt={2}>
                        <Typography variant="body2" color="text.secondary">
                            {t('auth.alreadyRegistered')}{' '}
                            <RouterLink to="/login" style={{ color: '#0284c7', fontWeight: 600, textDecoration: 'none' }}>
                                {t('auth.signInHere')}
                            </RouterLink>
                        </Typography>
                    </Box>
                </CardContent>
            </Card>
        </Container>
    );
}

