import React, { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
    Container,
    Grid,
    Card,
    Typography,
    Box,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    Stack,
    CircularProgress,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    Alert,
    Divider
} from '@mui/material';

// Icons
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import ScheduleIcon from '@mui/icons-material/Schedule';
import SendIcon from '@mui/icons-material/Send';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ReceiptIcon from '@mui/icons-material/Receipt';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SchoolIcon from '@mui/icons-material/School';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PriceCheckIcon from '@mui/icons-material/PriceCheck';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';

import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import ReceiptModal from '../../components/ReceiptModal';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip as RechartsTooltip,
    Legend
} from 'recharts';

function formatType(raw = '') {
    return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function getTypeCode(raw = '') {
    return raw.toLowerCase();
}

export default function UserDashboard() {
    const { user, isAdmin, isInstructor, loading: authLoading } = useAuth();
    const { t, formatCurrency } = useLanguage();
    const navigate = useNavigate();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    // Modals
    const [depositOpen, setDepositOpen] = useState(false);
    const [withdrawOpen, setWithdrawOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [receiptTx, setReceiptTx] = useState(null);

    // Form inputs
    const [selectedAccountId, setSelectedAccountId] = useState('');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [accountTypes, setAccountTypes] = useState([]);
    const [newAccountTypeId, setNewAccountTypeId] = useState('');
    const [newAccountName, setNewAccountName] = useState('');
    const [modalError, setModalError] = useState('');
    const [modalSuccess, setModalSuccess] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    const isStaff = isAdmin || isInstructor;

    const loadDashboard = async () => {
        try {
            const res = await api.get('/dashboard/user');
            setData(res.data);
            if (res.data.accounts?.length > 0) {
                setSelectedAccountId((prev) => {
                    const exists = res.data.accounts.some((a) => a.id === prev);
                    return exists ? prev : res.data.accounts[0].id;
                });
            }
        } catch (err) {
            console.error('Failed to load user dashboard:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadAccountTypes = async () => {
        try {
            const res = await api.get('/account-types');
            setAccountTypes(res.data.data || []);
            if (res.data.data?.length > 0) {
                setNewAccountTypeId(res.data.data[0].id);
            }
        } catch (err) {
            console.error('Failed to load account types:', err);
        }
    };

    useEffect(() => {
        if (authLoading) return;
        loadDashboard();
        loadAccountTypes();
    }, [user]);

    const resetModalForm = () => {
        setAmount('');
        setDescription('');
        setModalError('');
        setModalSuccess('');
    };

    const handleDeposit = async () => {
        setModalError('');
        setModalSuccess('');
        const amt = parseFloat(amount);
        if (isNaN(amt) || amt <= 0) { setModalError(t('userDash.invalidAmount')); return; }
        if (!selectedAccountId) { setModalError(t('userDash.selectAccount')); return; }
        setActionLoading(true);
        try {
            await api.post('/transactions/deposit', {
                account_id: selectedAccountId,
                amount: amt,
                description: description || t('userDash.depositDesc'),
            });
            setModalSuccess(t('userDash.depositSuccess'));
            setAmount('');
            setDescription('');
            await loadDashboard();
            setTimeout(() => setDepositOpen(false), 1200);
        } catch (err) {
            setModalError(err.response?.data?.message || t('userDash.depositFailed'));
        } finally {
            setActionLoading(false);
        }
    };

    const handleWithdraw = async () => {
        setModalError('');
        setModalSuccess('');
        const amt = parseFloat(amount);
        if (isNaN(amt) || amt <= 0) { setModalError(t('userDash.invalidAmount')); return; }
        if (!selectedAccountId) { setModalError(t('userDash.selectAccount')); return; }
        setActionLoading(true);
        try {
            await api.post('/transactions/withdraw', {
                account_id: selectedAccountId,
                amount: amt,
                description: description || t('userDash.withdrawDesc'),
            });
            setModalSuccess(t('userDash.withdrawSuccess'));
            setAmount('');
            setDescription('');
            await loadDashboard();
            setTimeout(() => setWithdrawOpen(false), 1200);
        } catch (err) {
            setModalError(err.response?.data?.message || t('userDash.withdrawFailed'));
        } finally {
            setActionLoading(false);
        }
    };

    const handleCreateAccount = async () => {
        setModalError('');
        setModalSuccess('');
        if (!newAccountTypeId) { setModalError(t('userDash.selectAccountType')); return; }
        setActionLoading(true);
        try {
            const res = await api.post('/accounts', {
                account_type_id: newAccountTypeId,
                account_name: newAccountName || undefined,
                initial_deposit: parseFloat(amount) || 0,
            });
            setModalSuccess(t('userDash.accountCreated'));
            await loadDashboard();
            setTimeout(() => setAccountOpen(false), 1200);
        } catch (err) {
            setModalError(err.response?.data?.message || t('userDash.accountFailed'));
        } finally {
            setActionLoading(false);
        }
    };

    if (loading || authLoading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>

            {/* Staff Banner */}
            {isStaff && (
                <Alert
                    severity="info"
                    icon={isAdmin ? <AdminPanelSettingsIcon /> : <SchoolIcon />}
                    sx={{ mb: 3 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            component={RouterLink}
                            to={isAdmin ? '/admin/dashboard' : '/instructor/dashboard'}
                        >
                            {isAdmin ? t('userDash.openAdminOverview') : t('userDash.openOfficerDash')}
                        </Button>
                    }
                >
                    {t('userDash.staffBanner')}
                </Alert>
            )}

            {/* Unverified Email Warning */}
            {!user?.email_verified_at && (
                <Alert
                    severity="warning"
                    sx={{ mb: 3, borderRadius: 2 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            component={RouterLink}
                            to="/profile"
                            sx={{ fontWeight: 700 }}
                        >
                            {t('userDash.verifyEmail')}
                        </Button>
                    }
                >
                    {t('userDash.emailUnverified', { email: user?.email })}
                </Alert>
            )}

            {/* Header Greeting & Quick Actions */}
            <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} mb={4} gap={2}>
                <Box>
                    <Typography variant="h4" fontWeight={800} gutterBottom>
                        {t('userDash.welcomeBack')} {user?.name}! 👋
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {t('userDash.subtitle')}
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1.5} flexWrap="wrap">
                    <Button variant="contained" color="primary" startIcon={<SendIcon />} onClick={() => navigate('/transfers')}>
                        {t('userDash.sendTransfer')}
                    </Button>
                    <Button variant="outlined" startIcon={<ArrowDownwardIcon />} onClick={() => { resetModalForm(); setDepositOpen(true); }}>
                        {t('userDash.deposit')}
                    </Button>
                    <Button variant="outlined" startIcon={<ArrowUpwardIcon />} onClick={() => { resetModalForm(); setWithdrawOpen(true); }}>
                        {t('userDash.withdraw')}
                    </Button>
                    <Button variant="outlined" color="secondary" startIcon={<AddCircleOutlineIcon />} onClick={() => { resetModalForm(); setAccountOpen(true); }}>
                        {t('userDash.openAccount')}
                    </Button>
                </Stack>
            </Box>

            {/* Primary KPI Summary Cards */}
            <Grid container spacing={2.5} mb={3}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title={t('dashboard.totalBalance')}
                        value={formatCurrency(data?.summary?.total_balance || 0)}
                        icon={<AccountBalanceWalletIcon />}
                        color="primary"
                        subtitle={`${t('common.account')}: ${data?.summary?.accounts_count || 0}`}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title={t('dashboard.activeAccounts')}
                        value={data?.summary?.accounts_count || 0}
                        icon={<AccountBalanceIcon />}
                        color="secondary"
                        subtitle={t('userDash.accountTypes')}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title={t('userDash.activeLoanDebt')}
                        value={formatCurrency(data?.summary?.total_loan_debt || 0)}
                        icon={<MonetizationOnIcon />}
                        color="info"
                        subtitle={`${data?.summary?.active_loans_count || 0} ${t('userDash.activeLoans')}`}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title={t('userDash.scheduledTransfers')}
                        value={data?.summary?.scheduled_transfers_count || 0}
                        icon={<ScheduleIcon />}
                        color="warning"
                        subtitle={t('userDash.activeRecurring')}
                    />
                </Grid>
            </Grid>

            {/* Secondary Financial Metrics */}
            <Grid container spacing={2.5} mb={4}>
                <Grid item xs={6} md={3}>
                    <StatCard
                        title={t('userDash.interestEarned')}
                        value={`+${formatCurrency(data?.summary?.interest_earned || 0)}`}
                        icon={<TrendingUpIcon />}
                        color="success"
                        subtitle={t('userDash.creditedYield')}
                    />
                </Grid>
                <Grid item xs={6} md={3}>
                    <StatCard
                        title={t('userDash.recentFees')}
                        value={formatCurrency(data?.summary?.recent_fees || 0)}
                        icon={<PriceCheckIcon />}
                        color="secondary"
                        subtitle={t('userDash.maintenanceFees')}
                    />
                </Grid>
                <Grid item xs={6} md={3}>
                    <StatCard
                        title={t('userDash.pendingApprovals')}
                        value={data?.summary?.pending_approvals || 0}
                        icon={<HourglassEmptyIcon />}
                        color="warning"
                        subtitle={t('userDash.awaitingReview')}
                    />
                </Grid>
                <Grid item xs={6} md={3}>
                    <StatCard
                        title={t('userDash.unreadNotifications')}
                        value={data?.summary?.unread_notifications || 0}
                        icon={<NotificationsActiveIcon />}
                        color="info"
                        subtitle={t('userDash.securityAlerts')}
                    />
                </Grid>
            </Grid>

            {/* Portfolio Visualizer */}
            {data?.accounts?.length > 0 && (
                <Grid container spacing={3} mb={4}>
                    <Grid item xs={12} md={5}>
                        <Card sx={{ p: 3, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <Typography variant="h6" fontWeight={800} gutterBottom>
                                {t('userDash.portfolioAllocation')}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }}>
                                {t('userDash.portfolioSubtitle')}
                            </Typography>
                            <Box sx={{ width: '100%', height: 220 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={(data?.balances_by_type || []).map(b => ({
                                                name: formatType(b.account_type),
                                                value: Number(b.total_balance) || 0
                                            }))}
                                            cx="50%" cy="50%"
                                            innerRadius={50} outerRadius={80}
                                            paddingAngle={4} dataKey="value"
                                        >
                                            {['#0284c7', '#10b981', '#f59e0b', '#8b5cf6'].map((color, index) => (
                                                <Cell key={`cell-${index}`} fill={color} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip formatter={(val) => `${Number(val).toLocaleString()} FRW`} />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </Box>
                        </Card>
                    </Grid>
                    <Grid item xs={12} md={7}>
                        <Card sx={{ p: 3, borderRadius: 3, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <Typography variant="h6" fontWeight={800} gutterBottom>
                                {t('userDash.liquidPosition')}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" mb={3}>
                                {t('userDash.totalAssetsSettled')}: <strong>{formatCurrency(data?.summary?.total_balance || 0)}</strong>
                            </Typography>
                            <Stack spacing={2}>
                                {(data?.balances_by_type || []).map((b, idx) => (
                                    <Box key={idx} display="flex" justifyContent="space-between" alignItems="center" p={1.5} sx={{ bgcolor: 'action.hover', borderRadius: 2 }}>
                                        <Box display="flex" alignItems="center" gap={1.5}>
                                            <Chip label={formatType(b.account_type)} size="small" color={idx === 0 ? 'primary' : idx === 1 ? 'success' : 'warning'} sx={{ fontWeight: 700 }} />
                                            <Typography variant="body2" fontWeight={600}>
                                                {b.count} {b.count === 1 ? t('userDash.accountSingular') : t('userDash.accountPlural')}
                                            </Typography>
                                        </Box>
                                        <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                                            {formatCurrency(b.total_balance)}
                                        </Typography>
                                    </Box>
                                ))}
                            </Stack>
                        </Card>
                    </Grid>
                </Grid>
            )}

            {/* My Accounts */}
            <Typography variant="h5" fontWeight={700} mb={2}>
                {t('userDash.myAccounts')}
            </Typography>
            <Grid container spacing={3} mb={4}>
                {data?.accounts?.length === 0 ? (
                    <Grid item xs={12}>
                        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
                            <AccountBalanceIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                            <Typography variant="h6" fontWeight={700} gutterBottom>
                                {t('userDash.noAccountsTitle')}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                {t('userDash.noAccountsBody')}
                            </Typography>
                            <Button variant="contained" startIcon={<AddCircleOutlineIcon />} onClick={() => { resetModalForm(); setAccountOpen(true); }}>
                                {t('userDash.openAccount')}
                            </Button>
                        </Paper>
                    </Grid>
                ) : (
                    data?.accounts?.map((acc) => {
                        const code = getTypeCode(acc.account_type);
                        return (
                            <Grid item xs={12} md={4} key={acc.id}>
                                <Card sx={{ p: 3, borderRadius: 3, position: 'relative' }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                        <Chip
                                            label={formatType(acc.account_type)}
                                            size="small"
                                            color={code === 'checking' ? 'primary' : code === 'savings' ? 'secondary' : 'default'}
                                            sx={{ fontWeight: 700, fontSize: '0.68rem' }}
                                        />
                                        <StatusBadge status={acc.status} />
                                    </Box>
                                    <Typography variant="subtitle1" fontWeight={700} noWrap>{acc.account_name}</Typography>
                                    <Typography variant="body2" color="text.secondary" fontFamily="monospace">{acc.account_number}</Typography>
                                    <Typography variant="h4" fontWeight={800} color="primary" sx={{ my: 2 }}>
                                        {formatCurrency(acc.balance)}
                                    </Typography>
                                    <Divider sx={{ my: 1.5 }} />
                                    <Box display="flex" justifyContent="space-between" alignItems="center">
                                        <Typography variant="caption" color="text.secondary">
                                            {t('userDash.interest')}: {code === 'savings' ? '4.5%' : code === 'fixed_deposit' ? '8.0%' : '0%'}
                                        </Typography>
                                        <Button size="small" onClick={() => navigate(`/accounts/${acc.id}`)}>
                                            {t('userDash.viewStatement')} →
                                        </Button>
                                    </Box>
                                </Card>
                            </Grid>
                        );
                    })
                )}
            </Grid>

            {/* Recent Transactions & Loan Schedules */}
            <Grid container spacing={3}>
                <Grid item xs={12} md={8}>
                    <Card sx={{ borderRadius: 3, p: 2 }}>
                        <Box display="flex" justifyContent="space-between" alignItems="center" p={2}>
                            <Typography variant="h6" fontWeight={700}>{t('userDash.recentTransactions')}</Typography>
                            <Button size="small" onClick={() => navigate('/transactions')}>{t('userDash.viewAll')}</Button>
                        </Box>
                        <TableContainer component={Paper} elevation={0}>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>{t('userDash.reference')}</TableCell>
                                        <TableCell>{t('userDash.type')}</TableCell>
                                        <TableCell align="right">{t('common.amount')}</TableCell>
                                        <TableCell>{t('common.status')}</TableCell>
                                        <TableCell>{t('common.date')}</TableCell>
                                        <TableCell align="right">{t('userDash.receipt')}</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {data?.recent_transactions?.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                                                {t('userDash.noTransactions')}
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        data?.recent_transactions?.map((tx) => (
                                            <TableRow key={tx.id} hover>
                                                <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{tx.reference}</TableCell>
                                                <TableCell sx={{ textTransform: 'capitalize' }}>{(tx.transaction_type || '').replace(/_/g, ' ')}</TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(tx.amount)}</TableCell>
                                                <TableCell><StatusBadge status={tx.status} /></TableCell>
                                                <TableCell sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                                                    {tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'N/A'}
                                                </TableCell>
                                                <TableCell align="right">
                                                    <IconButton size="small" onClick={() => setReceiptTx(tx)} title={t('userDash.viewReceipt')}>
                                                        <ReceiptIcon fontSize="small" />
                                                    </IconButton>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Card>
                </Grid>

                <Grid item xs={12} md={4}>
                    <Card sx={{ borderRadius: 3, p: 2 }}>
                        <Typography variant="h6" fontWeight={700} p={2}>{t('userDash.upcomingRepayments')}</Typography>
                        {data?.upcoming_installments?.length === 0 ? (
                            <Box p={3} textAlign="center" color="text.secondary">
                                <Typography variant="body2">{t('userDash.noInstallments')}</Typography>
                                <Button size="small" sx={{ mt: 1 }} onClick={() => navigate('/loans')}>
                                    {t('userDash.applyLoan')}
                                </Button>
                            </Box>
                        ) : (
                            <Stack spacing={2} p={1}>
                                {data?.upcoming_installments?.map((inst) => (
                                    <Paper key={inst.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                        <Box display="flex" justifyContent="space-between" alignItems="center">
                                            <Typography variant="subtitle2" fontWeight={700}>
                                                {t('userDash.installment')} #{inst.installment_number}
                                            </Typography>
                                            <Typography variant="subtitle2" color="error.main" fontWeight={700}>
                                                {formatCurrency(inst.total_amount)}
                                            </Typography>
                                        </Box>
                                        <Typography variant="caption" color="text.secondary">
                                            {t('userDash.dueDate')}: {inst.due_date}
                                        </Typography>
                                    </Paper>
                                ))}
                            </Stack>
                        )}
                    </Card>
                </Grid>
            </Grid>

            {/* Deposit Modal */}
            <Dialog open={depositOpen} onClose={() => setDepositOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle fontWeight={700}>{t('userDash.depositTitle')}</DialogTitle>
                <DialogContent dividers>
                    {modalError && <Alert severity="error" sx={{ mb: 2 }}>{modalError}</Alert>}
                    {modalSuccess && <Alert severity="success" sx={{ mb: 2 }}>{modalSuccess}</Alert>}
                    {data?.accounts?.length === 0 ? (
                        <Alert severity="warning" sx={{ mb: 2 }}>{t('userDash.noAccountsToDeposit')}</Alert>
                    ) : (
                        <TextField select fullWidth label={t('userDash.destinationAccount')} value={selectedAccountId} onChange={(e) => setSelectedAccountId(e.target.value)} margin="normal">
                            {data?.accounts?.map((acc) => (
                                <MenuItem key={acc.id} value={acc.id}>
                                    {acc.account_number} ({formatType(acc.account_type)}) — {formatCurrency(acc.balance)}
                                </MenuItem>
                            ))}
                        </TextField>
                    )}
                    <TextField fullWidth label={`${t('userDash.deposit')} (FRW)`} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} margin="normal" inputProps={{ min: '0.01', step: '0.01' }} required disabled={data?.accounts?.length === 0} />
                    <TextField fullWidth label={t('userDash.descriptionSource')} value={description} onChange={(e) => setDescription(e.target.value)} margin="normal" placeholder={t('userDash.depositPlaceholder')} disabled={data?.accounts?.length === 0} />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setDepositOpen(false)}>{t('common.cancel')}</Button>
                    <Button onClick={handleDeposit} variant="contained" disabled={actionLoading || data?.accounts?.length === 0}>
                        {actionLoading ? <CircularProgress size={20} /> : t('userDash.confirmDeposit')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Withdraw Modal */}
            <Dialog open={withdrawOpen} onClose={() => setWithdrawOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle fontWeight={700}>{t('userDash.withdrawTitle')}</DialogTitle>
                <DialogContent dividers>
                    {modalError && <Alert severity="error" sx={{ mb: 2 }}>{modalError}</Alert>}
                    {modalSuccess && <Alert severity="success" sx={{ mb: 2 }}>{modalSuccess}</Alert>}
                    {data?.accounts?.length === 0 ? (
                        <Alert severity="warning" sx={{ mb: 2 }}>{t('userDash.noAccountsToWithdraw')}</Alert>
                    ) : (
                        <TextField select fullWidth label={t('userDash.sourceAccount')} value={selectedAccountId} onChange={(e) => setSelectedAccountId(e.target.value)} margin="normal">
                            {data?.accounts?.map((acc) => (
                                <MenuItem key={acc.id} value={acc.id}>
                                    {acc.account_number} ({formatType(acc.account_type)}) — {formatCurrency(acc.balance)}
                                </MenuItem>
                            ))}
                        </TextField>
                    )}
                    <TextField fullWidth label={`${t('userDash.withdrawAmount')} (FRW)`} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} margin="normal" inputProps={{ min: '0.01', step: '0.01' }} required disabled={data?.accounts?.length === 0} />
                    <TextField fullWidth label={t('common.reason')} value={description} onChange={(e) => setDescription(e.target.value)} margin="normal" placeholder={t('userDash.withdrawPlaceholder')} disabled={data?.accounts?.length === 0} />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setWithdrawOpen(false)}>{t('common.cancel')}</Button>
                    <Button onClick={handleWithdraw} variant="contained" color="warning" disabled={actionLoading || data?.accounts?.length === 0}>
                        {actionLoading ? <CircularProgress size={20} /> : t('userDash.confirmWithdraw')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Open Account Modal */}
            <Dialog open={accountOpen} onClose={() => setAccountOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle fontWeight={700}>{t('userDash.openNewAccount')}</DialogTitle>
                <DialogContent dividers>
                    {modalError && <Alert severity="error" sx={{ mb: 2 }}>{modalError}</Alert>}
                    {modalSuccess && <Alert severity="success" sx={{ mb: 2 }}>{modalSuccess}</Alert>}
                    <TextField select fullWidth label={t('userDash.selectAccountType')} value={newAccountTypeId} onChange={(e) => setNewAccountTypeId(e.target.value)} margin="normal">
                        {accountTypes.map((type) => (
                            <MenuItem key={type.id} value={type.id}>
                                {type.name} — {t('userDash.minBalance')}: {formatCurrency(type.minimum_balance)} | {t('userDash.interest')}: {type.interest_rate}%
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField fullWidth label={t('userDash.accountNickname')} value={newAccountName} onChange={(e) => setNewAccountName(e.target.value)} margin="normal" placeholder={t('userDash.nicknamePlaceholder')} />
                    <TextField fullWidth label={`${t('userDash.initialDeposit')} (FRW)`} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} margin="normal" placeholder="0.00" inputProps={{ min: '0', step: '0.01' }} />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setAccountOpen(false)}>{t('common.cancel')}</Button>
                    <Button onClick={handleCreateAccount} variant="contained" color="secondary" disabled={actionLoading}>
                        {actionLoading ? <CircularProgress size={20} /> : t('userDash.openAccount')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Receipt Modal */}
            <ReceiptModal open={Boolean(receiptTx)} onClose={() => setReceiptTx(null)} transaction={receiptTx} />
        </Container>
    );
}
