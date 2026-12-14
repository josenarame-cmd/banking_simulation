import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Box,
    Button,
    Chip,
    Container,
    Divider,
    FormControl,
    Grid,
    IconButton,
    MenuItem,
    Paper,
    Select,
    Slider,
    Stack,
    Typography,
    useTheme,
} from '@mui/material';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded';
import Brightness4RoundedIcon from '@mui/icons-material/Brightness4Rounded';
import Brightness7RoundedIcon from '@mui/icons-material/Brightness7Rounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded';
import SavingsRoundedIcon from '@mui/icons-material/SavingsRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useColorMode } from '../context/ThemeContext';

export default function LandingPage() {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { user } = useAuth();
    const { language, setLanguage, t, formatCurrency } = useLanguage();
    const { toggleColorMode } = useColorMode();
    const startPath = user ? '/portal' : '/register';
    const primaryLabel = user ? t('landing.openBanking') : t('landing.primaryCta');
    const [monthlySaving, setMonthlySaving] = useState(150000);
    const [savingYears, setSavingYears] = useState(2);
    const totalContributions = monthlySaving * savingYears * 12;

    const features = [
        {
            icon: <AccountBalanceWalletRoundedIcon />,
            title: t('landing.features.accountsTitle'),
            body: t('landing.features.accountsBody'),
            color: '#0f9f6e',
        },
        {
            icon: <SwapHorizRoundedIcon />,
            title: t('landing.features.transfersTitle'),
            body: t('landing.features.transfersBody'),
            color: '#be9850',
        },
        {
            icon: <SavingsRoundedIcon />,
            title: t('landing.features.savingsTitle'),
            body: t('landing.features.savingsBody'),
            color: '#16856b',
        },
        {
            icon: <ShieldRoundedIcon />,
            title: t('landing.features.controlsTitle'),
            body: t('landing.features.controlsBody'),
            color: '#b88e3e',
        },
    ];

    const questions = [
        ['landing.faq.whatQuestion', 'landing.faq.whatAnswer'],
        ['landing.faq.realQuestion', 'landing.faq.realAnswer'],
        ['landing.faq.currencyQuestion', 'landing.faq.currencyAnswer'],
        ['landing.faq.startQuestion', 'landing.faq.startAnswer'],
    ];

    return (
        <Box key={language} data-no-auto-translate sx={{ minHeight: '100vh', color: '#f8fafc', bgcolor: '#071426' }}>
            <Box
                component="header"
                sx={{
                    position: 'relative',
                    zIndex: 2,
                    borderBottom: '1px solid rgba(226, 232, 240, 0.1)',
                    bgcolor: isDark ? '#050b17' : '#08182b',
                }}
            >
                <Container maxWidth="xl">
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ minHeight: 76, gap: 2 }}>
                        <Stack component={RouterLink} to="/" direction="row" alignItems="center" spacing={1.2} sx={{ textDecoration: 'none', color: 'inherit', flexShrink: 0 }}>
                            <Box
                                sx={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 2.5,
                                    display: 'grid',
                                    placeItems: 'center',
                                    color: 'white',
                                    background: 'linear-gradient(145deg, #086447, #19a977)',
                                    boxShadow: '0 8px 24px rgba(16, 185, 129, 0.22)',
                                }}
                            >
                                <AccountBalanceRoundedIcon />
                            </Box>
                            <Box>
                                <Typography sx={{ fontWeight: 900, fontSize: '1.12rem', letterSpacing: '-0.045em', lineHeight: 1 }}>
                                    Apex<span style={{ color: '#78dfb7' }}>Core</span>
                                </Typography>
                                <Typography variant="caption" sx={{ display: { xs: 'none', sm: 'block' }, color: '#9fb1c6', mt: 0.35 }}>
                                    {t('landing.brandDescriptor')}
                                </Typography>
                            </Box>
                        </Stack>

                        <Stack direction="row" alignItems="center" spacing={{ xs: 0.5, sm: 1 }}>
                            <FormControl size="small" sx={{ minWidth: { xs: 58, sm: 105 } }}>
                                <Select
                                    value={language}
                                    onChange={(event) => setLanguage(event.target.value)}
                                    inputProps={{ 'aria-label': t('landing.languageLabel') }}
                                    startAdornment={<LanguageRoundedIcon sx={{ display: { xs: 'none', sm: 'block' }, mr: 0.6, fontSize: 18, color: '#cbd5e1' }} />}
                                    sx={{
                                        height: 38,
                                        color: '#e2e8f0',
                                        borderRadius: 2,
                                        fontSize: '0.82rem',
                                        '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(226,232,240,0.22)' },
                                        '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(226,232,240,0.5)' },
                                        '& .MuiSelect-icon': { color: '#cbd5e1' },
                                        '& .MuiSelect-select': { py: 0.8, pl: 0.5 },
                                    }}
                                >
                                    <MenuItem value="rw">RW</MenuItem>
                                    <MenuItem value="en">EN</MenuItem>
                                    <MenuItem value="fr">FR</MenuItem>
                                </Select>
                            </FormControl>
                            <IconButton
                                onClick={toggleColorMode}
                                aria-label={t('landing.toggleTheme')}
                                size="small"
                                sx={{ width: 36, height: 36, color: '#e2e8f0', border: '1px solid rgba(226,232,240,0.22)' }}
                            >
                                {isDark ? <Brightness7RoundedIcon fontSize="small" /> : <Brightness4RoundedIcon fontSize="small" />}
                            </IconButton>
                            {!user && (
                                <Button component={RouterLink} to="/login" sx={{ display: { xs: 'none', sm: 'inline-flex' }, color: '#e2e8f0' }}>
                                    {t('landing.signIn')}
                                </Button>
                            )}
                            <Button
                                component={RouterLink}
                                to={startPath}
                                variant="contained"
                                sx={{
                                    minWidth: 0,
                                    px: { xs: 1.2, sm: 2 },
                                    py: 1,
                                    whiteSpace: 'nowrap',
                                    color: 'white',
                                    background: 'linear-gradient(110deg, #087754, #159b6e)',
                                    '&:hover': { background: 'linear-gradient(110deg, #099365, #18aa79)' },
                                }}
                            >
                                {user ? t('landing.openBanking') : t('landing.getStarted')}
                            </Button>
                        </Stack>
                    </Stack>
                </Container>
            </Box>

            <Box
                component="main"
                sx={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: { xs: 'auto', md: 'calc(100vh - 76px)' },
                    overflow: 'hidden',
                    isolation: 'isolate',
                    background: isDark
                        ? 'linear-gradient(118deg, #040c0a 0%, #081b16 54%, #121b13 100%)'
                        : 'linear-gradient(118deg, #06150f 0%, #0b2c20 54%, #172218 100%)',
                    '&::before': {
                        content: '""',
                        position: 'absolute',
                        zIndex: -1,
                        width: { xs: 420, md: 780 },
                        height: { xs: 420, md: 780 },
                        top: { xs: -230, md: -390 },
                        right: { xs: -210, md: -240 },
                        borderRadius: '50%',
                        background: 'radial-gradient(circle, rgba(16, 185, 129, 0.24), rgba(226, 190, 104, 0.1) 42%, transparent 70%)',
                        filter: 'blur(10px)',
                        animation: 'cinematic-drift 18s ease-in-out infinite alternate',
                        '@keyframes cinematic-drift': {
                            from: { transform: 'translate3d(-12px, 0, 0) scale(0.96)' },
                            to: { transform: 'translate3d(20px, 24px, 0) scale(1.04)' },
                        },
                        '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                    },
                    '&::after': {
                        content: '""',
                        position: 'absolute',
                        zIndex: -1,
                        inset: 0,
                        opacity: 0.12,
                        backgroundImage: 'linear-gradient(rgba(167,243,208,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(167,243,208,0.12) 1px, transparent 1px)',
                        backgroundSize: '72px 72px',
                        maskImage: 'radial-gradient(ellipse at 68% 48%, black 0%, transparent 72%)',
                        pointerEvents: 'none',
                    },
                }}
            >
                <Box
                    aria-hidden="true"
                    sx={{
                        position: 'absolute',
                        zIndex: -1,
                        width: { xs: 260, md: 520 },
                        height: { xs: 260, md: 520 },
                        borderRadius: '50%',
                        border: '1px solid rgba(232, 200, 120, 0.14)',
                        right: { xs: -160, md: '8%' },
                        bottom: { xs: -120, md: -260 },
                        boxShadow: '0 0 0 38px rgba(232,200,120,0.025), 0 0 0 84px rgba(232,200,120,0.02)',
                    }}
                />
                <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
                    <Grid container spacing={{ xs: 6, md: 5, lg: 9 }} alignItems="center" sx={{ py: { xs: 8, md: 8, lg: 10 } }}>
                        <Grid item xs={12} md={6}>
                            <Stack spacing={{ xs: 2.5, md: 3 }} sx={{ maxWidth: 640 }}>
                                <Chip
                                    label={t('landing.heroKicker')}
                                    variant="outlined"
                                    sx={{
                                        alignSelf: 'flex-start',
                                        px: 0.6,
                                        color: '#b7e9d1',
                                        borderColor: 'rgba(110,231,183,0.3)',
                                        bgcolor: 'rgba(14, 48, 36, 0.68)',
                                        fontWeight: 700,
                                        letterSpacing: 0.2,
                                    }}
                                />
                                <Typography
                                    component="h1"
                                    sx={{
                                        fontSize: { xs: '2.7rem', sm: '3.5rem', lg: '4.4rem', xl: '5rem' },
                                        lineHeight: 1.04,
                                        fontWeight: 800,
                                        letterSpacing: '-0.065em',
                                        color: '#f8fafc',
                                    }}
                                >
                                    {t('landing.heroTitle')}{' '}
                                    <Box
                                        component="span"
                                        sx={{
                                            background: 'linear-gradient(100deg, #77e0b7 8%, #e8c878 88%)',
                                            backgroundClip: 'text',
                                            color: 'transparent',
                                        }}
                                    >
                                        {t('landing.heroAccent')}
                                    </Box>
                                </Typography>
                                <Typography sx={{ maxWidth: 520, color: '#b7c8da', fontSize: { xs: '1rem', md: '1.08rem' }, lineHeight: 1.8 }}>
                                    {t('landing.heroBody')}
                                </Typography>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ pt: 0.5 }}>
                                    <Button
                                        component={RouterLink}
                                        to={startPath}
                                        variant="contained"
                                        size="large"
                                        endIcon={<ArrowForwardRoundedIcon />}
                                        sx={{
                                            px: 2.8,
                                            py: 1.35,
                                            color: 'white',
                                            background: 'linear-gradient(110deg, #087754, #159b6e)',
                                            boxShadow: '0 12px 32px rgba(16, 185, 129, 0.24)',
                                            '&:hover': { background: 'linear-gradient(110deg, #099365, #18aa79)', boxShadow: '0 16px 38px rgba(16, 185, 129, 0.32)' },
                                        }}
                                    >
                                        {primaryLabel}
                                    </Button>
                                    {!user && (
                                        <Button
                                            component={RouterLink}
                                            to="/login"
                                            variant="outlined"
                                            size="large"
                                            sx={{
                                                px: 2.8,
                                                py: 1.3,
                                                color: '#e2e8f0',
                                                borderColor: 'rgba(226,232,240,0.32)',
                                                '&:hover': { borderColor: '#e8c878', bgcolor: 'rgba(255,255,255,0.06)' },
                                            }}
                                        >
                                            {t('landing.signIn')}
                                        </Button>
                                    )}
                                </Stack>
                                <Typography variant="body2" sx={{ color: '#91a9c1', letterSpacing: 0.25 }}>
                                    {t('landing.heroMeta')}
                                </Typography>
                            </Stack>
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <Box sx={{ position: 'relative', maxWidth: 540, width: '100%', mx: 'auto' }}>
                                <Box
                                    aria-hidden="true"
                                    sx={{
                                        position: 'absolute',
                                        inset: '12% 8%',
                                        borderRadius: '50%',
                                        background: 'rgba(16, 185, 129, 0.2)',
                                        filter: 'blur(72px)',
                                    }}
                                />
                                <Paper
                                    elevation={0}
                                    sx={{
                                        position: 'relative',
                                        p: { xs: 2, sm: 3 },
                                        borderRadius: { xs: 4, sm: 5 },
                                        color: '#f8fafc',
                                        border: '1px solid rgba(226,232,240,0.14)',
                                        background: 'linear-gradient(145deg, rgba(17, 36, 58, 0.92), rgba(10, 23, 41, 0.86))',
                                        boxShadow: '0 34px 100px rgba(0,0,0,0.38)',
                                        backdropFilter: 'blur(22px)',
                                    }}
                                >
                                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                                        <Stack direction="row" alignItems="center" spacing={1.3}>
                                            <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2.5, color: '#91e6c1', bgcolor: 'rgba(16,185,129,0.12)' }}>
                                                <AccountBalanceWalletRoundedIcon />
                                            </Box>
                                            <Box>
                                                <Typography fontWeight={750}>{t('landing.previewTitle')}</Typography>
                                                <Typography variant="caption" sx={{ color: '#91a9c1' }}>{t('landing.previewSubtitle')}</Typography>
                                            </Box>
                                        </Stack>
                                        <Typography variant="overline" sx={{ color: '#91a9c1', letterSpacing: 1.4 }}>{t('landing.sample')}</Typography>
                                    </Stack>

                                    <Box
                                        sx={{
                                            p: { xs: 2.2, sm: 3 },
                                            borderRadius: 3.5,
                                            position: 'relative',
                                            overflow: 'hidden',
                                            border: '1px solid rgba(255,255,255,0.17)',
                                            background: 'linear-gradient(122deg, rgba(8,93,65,0.97), rgba(18,133,91,0.95) 55%, rgba(94,117,60,0.96))',
                                            '&::after': {
                                                content: '""',
                                                position: 'absolute',
                                                width: 230,
                                                height: 230,
                                                right: -120,
                                                top: -150,
                                                borderRadius: '50%',
                                                border: '1px solid rgba(255,255,255,0.2)',
                                                boxShadow: '0 0 0 32px rgba(255,255,255,0.04), 0 0 0 68px rgba(255,255,255,0.03)',
                                            },
                                        }}
                                    >
                                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                                            <Box>
                                                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.72)' }}>{t('landing.availableBalance')}</Typography>
                                                <Typography sx={{ mt: 0.8, fontSize: { xs: '1.8rem', sm: '2.2rem' }, fontWeight: 800, letterSpacing: '-0.045em' }}>
                                                    {formatCurrency(2450000)}
                                                </Typography>
                                            </Box>
                                            <AccountBalanceRoundedIcon sx={{ mt: 0.4, opacity: 0.7 }} />
                                        </Stack>
                                        <Box component="svg" viewBox="0 0 480 96" preserveAspectRatio="none" aria-hidden="true" sx={{ display: 'block', width: '100%', height: 78, mt: 1.5, overflow: 'visible' }}>
                                            <defs>
                                                <linearGradient id="balance-chart-fill" x1="0" x2="0" y1="0" y2="1">
                                                    <stop offset="0%" stopColor="#f4d786" stopOpacity="0.3" />
                                                    <stop offset="100%" stopColor="#f4d786" stopOpacity="0" />
                                                </linearGradient>
                                            </defs>
                                            <path d="M0 72 C34 70 42 57 76 61 S119 80 151 55 S204 48 231 52 S276 30 302 42 S350 57 379 31 S435 25 480 8 V96 H0 Z" fill="url(#balance-chart-fill)" />
                                            <path d="M0 72 C34 70 42 57 76 61 S119 80 151 55 S204 48 231 52 S276 30 302 42 S350 57 379 31 S435 25 480 8" fill="none" stroke="#f4d786" strokeWidth="2.5" />
                                        </Box>
                                        <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.6, color: 'rgba(255,255,255,0.72)' }}>
                                            <Typography variant="caption">{t('landing.accountLabel')}</Typography>
                                            <Typography variant="caption">•••• 2048</Typography>
                                        </Stack>
                                    </Box>

                                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2.5, pt: 2.2, borderTop: '1px solid rgba(226,232,240,0.12)' }}>
                                        <Stack direction="row" alignItems="center" spacing={1.2}>
                                            <Box sx={{ width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: 2, color: '#91e6c1', bgcolor: 'rgba(16,185,129,0.1)' }}>
                                                <ArrowOutwardRoundedIcon sx={{ fontSize: 19 }} />
                                            </Box>
                                            <Box>
                                                <Typography variant="body2" fontWeight={700}>{t('landing.transferExample')}</Typography>
                                                <Typography variant="caption" sx={{ color: '#91a9c1' }}>{t('landing.today')}</Typography>
                                            </Box>
                                        </Stack>
                                        <Typography variant="body2" fontWeight={750}>− {formatCurrency(45000)}</Typography>
                                    </Stack>
                                </Paper>
                                <Typography variant="caption" sx={{ display: 'block', mt: 1.5, textAlign: 'center', color: '#91a9c1' }}>
                                    {t('landing.previewDisclaimer')}
                                </Typography>
                            </Box>
                        </Grid>
                    </Grid>
                </Container>
            </Box>

            <Box component="section" sx={{ py: 3.5, bgcolor: 'background.default', color: 'text.primary' }}>
                <Container maxWidth="xl">
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
                        <Typography variant="overline" color="text.secondary" fontWeight={800} letterSpacing={1.2}>
                            {t('landing.platformAtAGlance')}
                        </Typography>
                        <Stack direction="row" spacing={{ xs: 2.5, sm: 5 }} flexWrap="wrap" useFlexGap>
                            {[
                                ['FRW', 'landing.currencyFact'],
                                ['3', 'landing.languagesFact'],
                                ['1', 'landing.platformFact'],
                            ].map(([value, key]) => (
                                <Stack key={key} direction="row" spacing={1} alignItems="center">
                                    <Typography sx={{ color: '#0f9f6e', fontSize: '1.35rem', fontWeight: 850 }}>{value}</Typography>
                                    <Typography variant="body2" color="text.secondary" fontWeight={650}>{t(key)}</Typography>
                                </Stack>
                            ))}
                        </Stack>
                    </Stack>
                </Container>
                <Container maxWidth="xl" sx={{ mt: 3.5 }}>
                    <Divider />
                </Container>
            </Box>

            <Box component="section" id="services" sx={{ py: { xs: 8, md: 10 }, bgcolor: 'background.paper', color: 'text.primary', scrollMarginTop: 88 }}>
                <Container maxWidth="xl">
                    <Stack spacing={1.5} sx={{ maxWidth: 650, mb: 5 }}>
                        <Typography variant="overline" sx={{ color: '#0f9f6e', fontWeight: 850, letterSpacing: 1.4 }}>
                            {t('landing.featuresEyebrow')}
                        </Typography>
                        <Typography component="h2" sx={{ fontSize: { xs: '2rem', md: '2.7rem' }, lineHeight: 1.15, fontWeight: 820, letterSpacing: '-0.05em' }}>
                            {t('landing.featuresTitle')}
                        </Typography>
                        <Typography color="text.secondary" sx={{ lineHeight: 1.75 }}>{t('landing.featuresBody')}</Typography>
                    </Stack>
                    <Grid container spacing={2.2}>
                        {features.map((feature) => (
                            <Grid item xs={12} sm={6} lg={3} key={feature.title}>
                                <Paper
                                    variant="outlined"
                                    sx={{
                                        height: '100%',
                                        p: 2.6,
                                        borderRadius: 3.5,
                                        borderColor: 'rgba(15, 159, 110, 0.16)',
                                        transition: 'transform 180ms ease, box-shadow 180ms ease',
                                        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 16px 34px rgba(13, 69, 48, 0.1)' },
                                    }}
                                >
                                    <Box sx={{ width: 46, height: 46, mb: 2.2, borderRadius: 2.5, display: 'grid', placeItems: 'center', color: feature.color, bgcolor: `${feature.color}18`, '& svg': { fontSize: 24 } }}>
                                        {feature.icon}
                                    </Box>
                                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>{feature.title}</Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.75 }}>{feature.body}</Typography>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>
                </Container>
            </Box>

            <Box component="section" id="workflow" sx={{ py: { xs: 8, md: 10 }, bgcolor: 'background.default', color: 'text.primary', scrollMarginTop: 88 }}>
                <Container maxWidth="xl">
                    <Grid container spacing={5} alignItems="center">
                        <Grid item xs={12} md={5}>
                            <Typography variant="overline" sx={{ color: '#0f9f6e', fontWeight: 850, letterSpacing: 1.4 }}>
                                {t('landing.workflowEyebrow')}
                            </Typography>
                            <Typography component="h2" sx={{ mt: 1.3, fontSize: { xs: '2rem', md: '2.7rem' }, lineHeight: 1.15, fontWeight: 820, letterSpacing: '-0.05em' }}>
                                {t('landing.workflowTitle')}
                            </Typography>
                            <Typography color="text.secondary" sx={{ mt: 2, lineHeight: 1.8 }}>{t('landing.workflowBody')}</Typography>
                            <Button
                                component={RouterLink}
                                to={startPath}
                                variant="contained"
                                endIcon={<ArrowForwardRoundedIcon />}
                                sx={{ mt: 3, bgcolor: '#0f9f6e', '&:hover': { bgcolor: '#0b8059' } }}
                            >
                                {primaryLabel}
                            </Button>
                        </Grid>
                        <Grid item xs={12} md={7}>
                            <Stack spacing={1.5}>
                                {[
                                    ['01', 'landing.stepOneTitle', 'landing.stepOneBody', <AccountBalanceRoundedIcon />],
                                    ['02', 'landing.stepTwoTitle', 'landing.stepTwoBody', <PaymentsRoundedIcon />],
                                    ['03', 'landing.stepThreeTitle', 'landing.stepThreeBody', <ShieldRoundedIcon />],
                                ].map(([number, title, body, icon]) => (
                                    <Paper key={number} variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3, borderColor: 'rgba(15,159,110,0.16)' }}>
                                        <Stack direction="row" spacing={2} alignItems="center">
                                            <Typography sx={{ fontWeight: 850, color: '#a47c2d', minWidth: 25 }}>{number}</Typography>
                                            <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2.5, bgcolor: 'rgba(15,159,110,0.1)', color: '#0f9f6e' }}>
                                                {icon}
                                            </Box>
                                            <Box>
                                                <Typography fontWeight={800}>{t(title)}</Typography>
                                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35, lineHeight: 1.65 }}>{t(body)}</Typography>
                                            </Box>
                                        </Stack>
                                    </Paper>
                                ))}
                            </Stack>
                        </Grid>
                    </Grid>
                </Container>
            </Box>

            <Box component="section" id="calculator" sx={{ py: { xs: 8, md: 10 }, bgcolor: 'background.paper', color: 'text.primary', scrollMarginTop: 88 }}>
                <Container maxWidth="xl">
                    <Grid container spacing={5} alignItems="center">
                        <Grid item xs={12} md={5}>
                            <Typography variant="overline" sx={{ color: '#0f9f6e', fontWeight: 850, letterSpacing: 1.4 }}>
                                {t('landing.calculatorEyebrow')}
                            </Typography>
                            <Typography component="h2" sx={{ mt: 1.3, fontSize: { xs: '2rem', md: '2.7rem' }, lineHeight: 1.15, fontWeight: 820, letterSpacing: '-0.05em' }}>
                                {t('landing.calculatorTitle')}
                            </Typography>
                            <Typography color="text.secondary" sx={{ mt: 2, lineHeight: 1.8 }}>{t('landing.calculatorBody')}</Typography>
                        </Grid>
                        <Grid item xs={12} md={7}>
                            <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3.5 }, borderRadius: 3.5, borderColor: 'rgba(15,159,110,0.18)' }}>
                                <Stack direction="row" alignItems="center" spacing={1.2} sx={{ mb: 3 }}>
                                    <TrendingUpRoundedIcon sx={{ color: '#0f9f6e' }} />
                                    <Typography variant="h6" fontWeight={800}>{t('landing.calculatorCardTitle')}</Typography>
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={4}>
                                    <Box sx={{ flex: 1 }}>
                                        <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                                            <Typography variant="body2" color="text.secondary">{t('landing.monthlyDeposit')}</Typography>
                                            <Typography fontWeight={800}>{formatCurrency(monthlySaving)}</Typography>
                                        </Stack>
                                        <Slider
                                            aria-label={t('landing.monthlyDeposit')}
                                            min={25000}
                                            max={500000}
                                            step={25000}
                                            value={monthlySaving}
                                            onChange={(_, value) => setMonthlySaving(value)}
                                            sx={{ mt: 1.4, mb: 2, color: '#0f9f6e' }}
                                        />
                                        <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                                            <Typography variant="body2" color="text.secondary">{t('landing.savingPeriod')}</Typography>
                                            <Typography fontWeight={800}>{t('landing.yearsCount').replace('{years}', savingYears)}</Typography>
                                        </Stack>
                                        <Slider
                                            aria-label={t('landing.savingPeriod')}
                                            min={1}
                                            max={5}
                                            step={1}
                                            marks
                                            value={savingYears}
                                            onChange={(_, value) => setSavingYears(value)}
                                            sx={{ mt: 1.4, color: '#0f9f6e' }}
                                        />
                                    </Box>
                                    <Box sx={{ minWidth: { sm: 235 }, p: 2.5, borderRadius: 3, bgcolor: isDark ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.07)' }}>
                                        <Typography variant="body2" color="text.secondary">{t('landing.totalContributions')}</Typography>
                                        <Typography sx={{ mt: 1, color: '#0f9f6e', fontSize: { xs: '1.6rem', sm: '1.9rem' }, fontWeight: 850, letterSpacing: '-0.04em' }}>
                                            {formatCurrency(totalContributions)}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.2, lineHeight: 1.6 }}>
                                            {t('landing.calculatorDisclaimer')}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Paper>
                        </Grid>
                    </Grid>
                </Container>
            </Box>

            <Box component="section" id="faq" sx={{ py: { xs: 8, md: 10 }, bgcolor: 'background.default', color: 'text.primary', scrollMarginTop: 88 }}>
                <Container maxWidth="md">
                    <Stack spacing={1.5} alignItems="center" sx={{ mb: 4, textAlign: 'center' }}>
                        <Typography variant="overline" sx={{ color: '#0f9f6e', fontWeight: 850, letterSpacing: 1.4 }}>
                            {t('landing.faqEyebrow')}
                        </Typography>
                        <Typography component="h2" sx={{ fontSize: { xs: '2rem', md: '2.7rem' }, lineHeight: 1.15, fontWeight: 820, letterSpacing: '-0.05em' }}>
                            {t('landing.faqTitle')}
                        </Typography>
                    </Stack>
                    {questions.map(([question, answer]) => (
                        <Accordion key={question} disableGutters elevation={0} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'transparent', '&::before': { display: 'none' } }}>
                            <AccordionSummary expandIcon={<ExpandMoreRoundedIcon sx={{ color: '#0f9f6e' }} />} sx={{ py: 0.75 }}>
                                <Typography fontWeight={750}>{t(question)}</Typography>
                            </AccordionSummary>
                            <AccordionDetails sx={{ pt: 0, pb: 2.5 }}>
                                <Typography color="text.secondary" sx={{ lineHeight: 1.8 }}>{t(answer)}</Typography>
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </Container>
            </Box>

            <Container maxWidth="xl" sx={{ py: { xs: 6, md: 8 } }}>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 3, sm: 5, md: 6 },
                        borderRadius: { xs: 3.5, md: 4.5 },
                        color: 'white',
                        background: 'linear-gradient(115deg, #07543b, #0f9f6e 58%, #b88e3e)',
                        overflow: 'hidden',
                        position: 'relative',
                    }}
                >
                    <Box aria-hidden="true" sx={{ position: 'absolute', width: 340, height: 340, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.17)', right: -100, top: -220, boxShadow: '0 0 0 40px rgba(255,255,255,0.04), 0 0 0 84px rgba(255,255,255,0.025)' }} />
                    <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between" spacing={3} sx={{ position: 'relative' }}>
                        <Box sx={{ maxWidth: 650 }}>
                            <Typography component="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.35rem' }, fontWeight: 850, letterSpacing: '-0.04em' }}>
                                {t('landing.finalTitle')}
                            </Typography>
                            <Typography sx={{ mt: 1.2, color: 'rgba(255,255,255,0.84)', lineHeight: 1.75 }}>{t('landing.finalBody')}</Typography>
                        </Box>
                        <Button
                            component={RouterLink}
                            to={startPath}
                            variant="contained"
                            endIcon={<ArrowForwardRoundedIcon />}
                            sx={{ px: 2.5, py: 1.3, flexShrink: 0, color: '#073d2c', bgcolor: 'white', '&:hover': { bgcolor: '#f1f5f0' } }}
                        >
                            {primaryLabel}
                        </Button>
                    </Stack>
                </Paper>
            </Container>

            <Box component="footer" sx={{ py: 3, borderTop: 1, borderColor: 'divider', bgcolor: 'background.default', color: 'text.secondary' }}>
                <Container maxWidth="xl">
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                            <AccountBalanceRoundedIcon sx={{ color: '#0f9f6e', fontSize: 20 }} />
                            <Typography variant="body2" fontWeight={850} color="text.primary">ApexCore</Typography>
                            <Typography variant="caption">· {t('landing.brandDescriptor')}</Typography>
                        </Stack>
                        <Typography variant="caption">{t('landing.footerNote')}</Typography>
                    </Stack>
                </Container>
            </Box>
        </Box>
    );
}
