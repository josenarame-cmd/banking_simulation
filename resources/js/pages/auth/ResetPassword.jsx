import React, { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Container, TextField, Typography } from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import api from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';

export default function ResetPassword() {
    const { token } = useParams();
    const [searchParams] = useSearchParams();
    const { t } = useLanguage();
    const [email, setEmail] = useState(searchParams.get('email') || '');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            await api.post('/reset-password', {
                token,
                email,
                password,
                password_confirmation: passwordConfirmation,
            });
            setSuccess(t('auth.resetSuccess'));
        } catch (requestError) {
            setError(requestError.response?.data?.message || t('auth.invalidResetLink'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container maxWidth="sm" sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', py: 4 }}>
            <Card sx={{ width: '100%', p: { xs: 2, md: 3 }, borderRadius: 3 }}>
                <CardContent>
                    <Box textAlign="center" mb={3}>
                        <AccountBalanceIcon color="primary" sx={{ fontSize: 40 }} />
                        <Typography variant="h5" fontWeight={800}>{t('auth.resetPassword')}</Typography>
                    </Box>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                    {!success && (
                        <form onSubmit={handleSubmit}>
                            <TextField
                                fullWidth
                                type="email"
                                label={t('auth.emailAddress')}
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                autoComplete="email"
                                required
                                sx={{ mb: 2 }}
                            />
                            <TextField
                                fullWidth
                                type="password"
                                label={t('auth.newPassword')}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                autoComplete="new-password"
                                inputProps={{ minLength: 8 }}
                                required
                                sx={{ mb: 2 }}
                            />
                            <TextField
                                fullWidth
                                type="password"
                                label={t('auth.confirmNewPassword')}
                                value={passwordConfirmation}
                                onChange={(event) => setPasswordConfirmation(event.target.value)}
                                autoComplete="new-password"
                                inputProps={{ minLength: 8 }}
                                required
                            />
                            <Button type="submit" fullWidth variant="contained" disabled={loading} sx={{ mt: 3, mb: 2 }}>
                                {loading ? <CircularProgress size={24} color="inherit" /> : t('auth.resetSubmit')}
                            </Button>
                        </form>
                    )}
                    <Box textAlign="center">
                        <RouterLink to="/login">{t('auth.backToLogin')}</RouterLink>
                    </Box>
                </CardContent>
            </Card>
        </Container>
    );
}
