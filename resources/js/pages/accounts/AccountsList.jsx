import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Container,
    Card,
    Typography,
    Box,
    Button,
    TextField,
    MenuItem,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    IconButton,
    Chip,
    CircularProgress,
    LinearProgress,
    Stack,
    Pagination,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Alert,
    Tabs,
    Tab
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';

export default function AccountsList() {
    const { user, loading: authLoading } = useAuth();
    const { t, formatCurrency, language } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();

    const isStaff = user?.role === 'admin' || user?.role === 'officer';
    // If on /admin/accounts, default to All Accounts (0). On /accounts, if staff, default to All (0), customer defaults to 1.
    const [viewTab, setViewTab] = useState(() => (location.pathname.startsWith('/admin') || isStaff) ? 0 : 1);

    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Modal for New Account
    const [openModal, setOpenModal] = useState(false);
    const [accountTypes, setAccountTypes] = useState([]);
    const [newTypeId, setNewTypeId] = useState('');
    const [newAccName, setNewAccName] = useState('');
    const [deposit, setDeposit] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [loadError, setLoadError] = useState('');

    // Sync tab when navigating between /admin/accounts and /accounts
    useEffect(() => {
        if (location.pathname.startsWith('/admin')) {
            setViewTab(0);
        }
    }, [location.pathname]);

    // Debounce search input by 300ms
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const showingAll = isStaff && viewTab === 0;

    const loadAccounts = async () => {
        setLoading(true);
        setLoadError('');
        try {
            if (showingAll) {
                const res = await api.get('/accounts', {
                    params: {
                        search: debouncedSearch,
                        account_type: typeFilter,
                        status: statusFilter,
                        page,
                    }
                });
                setAccounts(res.data.data || []);
                setTotalPages(res.data.last_page || 1);
            } else {
                const res = await api.get('/my-accounts');
                let list = res.data.accounts || [];
                if (typeFilter) {
                    list = list.filter(a => {
                        const t = typeof a.account_type === 'object' ? a.account_type?.code : a.account_type;
                        return String(t).toLowerCase() === typeFilter.toLowerCase();
                    });
                }
                if (statusFilter) {
                    list = list.filter(a => a.status === statusFilter);
                }
                if (debouncedSearch) {
                    const s = debouncedSearch.toLowerCase();
                    list = list.filter(a =>
                        (a.account_number || '').toLowerCase().includes(s) ||
                        (a.account_name || '').toLowerCase().includes(s)
                    );
                }
                setAccounts(list);
                setTotalPages(1);
            }
        } catch (err) {
            console.error(err);
            setLoadError(err.response?.data?.message || t('accounts.loadFailed'));
            setAccounts([]);
        } finally {
            setLoading(false);
        }
    };

    const loadTypes = async () => {
        try {
            const res = await api.get('/account-types');
            setAccountTypes(res.data.data || []);
            if (res.data.data?.length > 0) setNewTypeId(res.data.data[0].id);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        if (authLoading) return;
        loadAccounts();
    }, [debouncedSearch, typeFilter, statusFilter, page, user, viewTab]);

    useEffect(() => {
        loadTypes();
    }, []);

    const handleCreateAccount = async () => {
        setErrorMsg('');
        setSuccessMsg('');
        setSubmitting(true);
        try {
            await api.post('/accounts', {
                account_type_id: newTypeId,
                account_name: newAccName,
                initial_deposit: parseFloat(deposit) || 0,
            });
            setSuccessMsg(t('accounts.accountOpened'));
            await loadAccounts();
            setTimeout(() => {
                setOpenModal(false);
                setDeposit('');
                setNewAccName('');
            }, 1000);
        } catch (err) {
            setErrorMsg(err.response?.data?.message || t('accounts.accountOpenFailed'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleBlock = async (id) => {
        const reason = prompt(t('accounts.blockReasonPrompt'));
        if (!reason) return;
        try {
            await api.post(`/accounts/${id}/block`, { reason });
            loadAccounts();
        } catch (err) {
            alert(err.response?.data?.message || t('accounts.actionFailed'));
        }
    };

    const handleUnblock = async (id) => {
        if (!window.confirm(t('accounts.restoreConfirm'))) return;
        try {
            await api.post(`/accounts/${id}/unblock`);
            loadAccounts();
        } catch (err) {
            alert(err.response?.data?.message || t('accounts.actionFailed'));
        }
    };

    const formatType = (val) => {
        if (!val) return 'N/A';
        const str = typeof val === 'object' ? (val.code || val.name || '') : String(val);
        const code = str.toLowerCase();
        if (code === 'checking' || code.includes('checking')) return t('accounts.checking');
        if (code === 'savings' || code.includes('savings')) return t('accounts.savings');
        if (code.includes('fixed') || code.includes('fixed_deposit')) return t('accounts.fixedDeposit');
        return str.replace(/_/g, ' ').toUpperCase() || 'N/A';
    };

    const getTypeCode = (val) => {
        if (!val) return '';
        return (typeof val === 'object' ? (val.code || val.name || '') : String(val)).toLowerCase();
    };

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Box>
                    <Typography variant="h4" fontWeight={800} gutterBottom>
                        {showingAll ? t('accounts.directoryTitle') : t('accounts.myTitle')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {showingAll
                            ? t('accounts.directorySubtitle')
                            : t('accounts.mySubtitle')}
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => { setErrorMsg(''); setSuccessMsg(''); setOpenModal(true); }}
                >
                    {t('accounts.openNew')}
                </Button>
            </Box>

            {/* Role Tabs for Staff (Admin & Instructor) */}
            {isStaff && (
                <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                    <Tabs value={viewTab} onChange={(e, val) => { setViewTab(val); setPage(1); }}>
                        <Tab label={t('accounts.allSystem')} />
                        <Tab label={t('accounts.myPersonal')} />
                    </Tabs>
                </Box>
            )}

            {/* Filters Bar */}
            <Card sx={{ p: 2, mb: 3, borderRadius: 3 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <TextField
                        size="small"
                        label={t('accounts.searchLabel')}
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        sx={{ minWidth: 260 }}
                        placeholder={t('accounts.searchPlaceholder')}
                    />
                    <TextField
                        select
                        size="small"
                        label={t('accounts.accountType')}
                        value={typeFilter}
                        onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                        sx={{ minWidth: 160 }}
                    >
                        <MenuItem value="">{t('accounts.allTypes')}</MenuItem>
                        <MenuItem value="checking">{t('accounts.checking')}</MenuItem>
                        <MenuItem value="savings">{t('accounts.savings')}</MenuItem>
                        <MenuItem value="fixed_deposit">{t('accounts.fixedDeposit')}</MenuItem>
                    </TextField>
                    <TextField
                        select
                        size="small"
                        label={t('accounts.accountStatus')}
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                        sx={{ minWidth: 140 }}
                    >
                        <MenuItem value="">{t('status.all')}</MenuItem>
                        <MenuItem value="active">{t('status.active')}</MenuItem>
                        <MenuItem value="blocked">{t('status.blocked')}</MenuItem>
                        <MenuItem value="closed">{t('status.closed')}</MenuItem>
                    </TextField>
                </Stack>
            </Card>

            {/* Table */}
            <Card sx={{ borderRadius: 3, position: 'relative' }}>
                {loadError && (
                    <Alert severity="error" sx={{ m: 2 }}>
                        {loadError}
                        <Button size="small" sx={{ ml: 1 }} onClick={loadAccounts}>
                            {t('common.refresh')}
                        </Button>
                    </Alert>
                )}
                {loading && (
                    <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }} />
                )}
                <TableContainer component={Paper} elevation={0}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>{t('accounts.accountNumber')}</TableCell>
                                <TableCell>{t('accounts.accountTitle')}</TableCell>
                                {showingAll && <TableCell>{t('accounts.owner')}</TableCell>}
                                <TableCell>{t('accounts.type')}</TableCell>
                                <TableCell align="right">{t('accounts.availableBalance')}</TableCell>
                                <TableCell>{t('common.status')}</TableCell>
                                <TableCell>{t('accounts.maturityTerms')}</TableCell>
                                <TableCell align="center">{t('common.actions')}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading && accounts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={showingAll ? 8 : 7} align="center" sx={{ py: 5 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : accounts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={showingAll ? 8 : 7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        {t('accounts.noAccountsFound')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                accounts.map((acc) => {
                                    const code = getTypeCode(acc.account_type);
                                    return (
                                        <TableRow key={acc.id} hover sx={{ opacity: loading ? 0.7 : 1 }}>
                                            <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                                                {acc.account_number}
                                            </TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>
                                                {acc.account_name}
                                            </TableCell>
                                            {showingAll && (
                                                <TableCell>
                                                    {acc.user?.name || 'N/A'}
                                                </TableCell>
                                            )}
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    label={formatType(acc.account_type)}
                                                    color={code === 'checking' ? 'primary' : code === 'savings' ? 'secondary' : 'default'}
                                                    sx={{ fontWeight: 600, fontSize: '0.68rem' }}
                                                />
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main', fontSize: '0.95rem' }}>
                                                {formatCurrency(acc.balance)}
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge status={acc.status} />
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                                                {acc.maturity_date
                                                    ? `${t('accounts.matures')}: ${new Date(acc.maturity_date).toLocaleDateString(language === 'rw' ? 'rw-RW' : language === 'fr' ? 'fr-FR' : 'en-US')}`
                                                    : t('accounts.standard')}
                                            </TableCell>
                                            <TableCell align="center">
                                                <IconButton size="small" onClick={() => navigate(`/accounts/${acc.id}`)} title={t('accounts.viewDetails')}>
                                                    <VisibilityIcon fontSize="small" />
                                                </IconButton>
                                                {showingAll && (
                                                    acc.status === 'blocked' ? (
                                                        <IconButton size="small" color="success" onClick={() => handleUnblock(acc.id)} title={t('accounts.unblock')}>
                                                            <CheckCircleIcon fontSize="small" />
                                                        </IconButton>
                                                    ) : (
                                                        <IconButton size="small" color="error" onClick={() => handleBlock(acc.id)} title={t('accounts.block')}>
                                                            <BlockIcon fontSize="small" />
                                                        </IconButton>
                                                    )
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                {totalPages > 1 && (
                    <Box display="flex" justifyContent="center" p={2}>
                        <Pagination count={totalPages} page={page} onChange={(e, val) => setPage(val)} color="primary" />
                    </Box>
                )}
            </Card>

            {/* Create Account Modal */}
            <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
                <DialogTitle fontWeight={700}>{t('accounts.openModalTitle')}</DialogTitle>
                <DialogContent dividers>
                    {errorMsg && <Alert severity="error" sx={{ mb: 2 }}>{errorMsg}</Alert>}
                    {successMsg && <Alert severity="success" sx={{ mb: 2 }}>{successMsg}</Alert>}
                    <TextField
                        select
                        fullWidth
                        label={t('accounts.accountType')}
                        value={newTypeId}
                        onChange={(e) => setNewTypeId(e.target.value)}
                        margin="normal"
                    >
                        {accountTypes.map((accountType) => (
                            <MenuItem key={accountType.id} value={accountType.id}>
                                {accountType.name} ({t('accounts.minimum')}: {formatCurrency(accountType.minimum_balance)} | {t('accounts.rate')}: {accountType.interest_rate}% | {t('accounts.term')}: {accountType.lock_period_days} {t('loans.months')})
                            </MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        fullWidth
                        label={t('accounts.accountName')}
                        value={newAccName}
                        onChange={(e) => setNewAccName(e.target.value)}
                        margin="normal"
                        placeholder={t('accounts.accountNamePlaceholder')}
                    />
                    <TextField
                        fullWidth
                        label={`${t('accounts.initialBalance')} (FRW)`}
                        type="number"
                        value={deposit}
                        onChange={(e) => setDeposit(e.target.value)}
                        margin="normal"
                        placeholder="0.00"
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setOpenModal(false)}>{t('common.cancel')}</Button>
                    <Button onClick={handleCreateAccount} variant="contained" disabled={submitting}>
                        {submitting ? <CircularProgress size={20} /> : t('accounts.confirmOpen')}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
}
