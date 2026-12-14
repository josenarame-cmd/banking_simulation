import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Container,
    Card,
    Typography,
    Box,
    Button,
    Grid,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    CircularProgress,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    Alert,
    LinearProgress,
    Stack,
    IconButton,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Tooltip,
} from '@mui/material';

import AddIcon from '@mui/icons-material/Add';
import PaymentIcon from '@mui/icons-material/Payment';
import ScheduleIcon from '@mui/icons-material/Schedule';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../api/client';

function formatBytes(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}

function formatLoanDateTime(value, language) {
    if (!value) return '—';
    const locale = language === 'rw' ? 'rw-RW' : language === 'fr' ? 'fr-FR' : 'en-US';
    return new Date(value).toLocaleString(locale, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function LoansPage() {
    const { user, loading: authLoading } = useAuth();
    const { t, formatCurrency, language } = useLanguage();
    const navigate = useNavigate();

    // Status filter chip
    const [statusFilter, setStatusFilter] = useState('all');

    const [loans, setLoans]     = useState([]);
    const [loading, setLoading] = useState(true);
    const [accounts, setAccounts] = useState([]);

    // ── Application Modal ─────────────────────────────────────────
    const [applyOpen, setApplyOpen]                   = useState(false);
    const [receivingAccountId, setReceivingAccountId] = useState('');
    const [principalAmount, setPrincipalAmount]       = useState('250000');
    const [termMonths, setTermMonths]                 = useState('6');
    const [purpose, setPurpose]                       = useState('');
    const [applyError, setApplyError]                 = useState('');
    const [applySuccess, setApplySuccess]             = useState('');
    const [submitting, setSubmitting]                 = useState(false);
    const [uploadedFiles, setUploadedFiles]           = useState([]); // [{file, type}]

    // ── Repay Modal ───────────────────────────────────────────────
    const [repayLoan, setRepayLoan]     = useState(null);
    const [repayAmount, setRepayAmount] = useState('');
    const [repayError, setRepayError]   = useState('');
    const [repaySuccess, setRepaySuccess] = useState('');

    // ── Schedule Viewer ───────────────────────────────────────────
    const [viewLoan, setViewLoan]               = useState(null);

    // ── Document In-App Reader Modal ──────────────────────────────
    const [previewDoc, setPreviewDoc]           = useState(null);

    const getDocumentUrl = (docId) => {
        if (!docId) return '';
        const token = localStorage.getItem('banking_token') || '';
        const isSubfolder = window.location.pathname.startsWith('/banking/public');
        const base = isSubfolder ? '/banking/public/api' : '/api';
        return `${base}/loan-documents/${docId}/view?token=${encodeURIComponent(token)}`;
    };

    // ── Load Personal Loans ───────────────────────────────────────
    const loadData = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const [loansRes, accRes] = await Promise.all([
                api.get('/my-loans'),
                api.get('/my-accounts')
            ]);
            let list = loansRes.data.data || [];
            if (statusFilter !== 'all') {
                list = list.filter(l => l.status === statusFilter);
            }
            setLoans(list);
            const userAccounts = accRes.data.accounts || [];
            setAccounts(userAccounts);
            if (userAccounts.length > 0 && !receivingAccountId) {
                setReceivingAccountId(userAccounts[0].id);
            }
        } catch (err) {
            console.error('Failed to load personal loans:', err);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        if (authLoading) return;
        loadData();
    }, [user, statusFilter]);

    // ── Auto-refresh loan status while any application is pending ──
    useEffect(() => {
        if (!user) return;
        const hasPending = loans.some(l => l.status === 'pending');
        if (!hasPending) return;

        const pollTimer = setInterval(() => {
            loadData(true); // silent background refresh
        }, 5000);

        return () => clearInterval(pollTimer);
    }, [user, loans]);

    // ── Apply Submit ─────────────────────────────────────────────
    const handleApplySubmit = async (e) => {
        e.preventDefault();
        setApplyError('');
        setApplySuccess('');
        setSubmitting(true);

        const formData = new FormData();
        formData.append('account_id', receivingAccountId);
        formData.append('principal_amount', principalAmount);
        formData.append('term_months', termMonths);
        formData.append('purpose', purpose);

        uploadedFiles.forEach((item, i) => {
            formData.append(`documents[${i}]`, item.file);
            formData.append(`document_types[${i}]`, item.type);
        });

        try {
            await api.post('/loans/apply', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setApplySuccess(t('loans.applySuccess', 'Loan application submitted! It is now pending administrative review.'));
            await loadData();
            setTimeout(() => {
                setApplyOpen(false);
                setPurpose('');
                setUploadedFiles([]);
                setApplySuccess('');
            }, 1200);
        } catch (err) {
            setApplyError(err.response?.data?.message || t('common.error', 'Failed to submit loan application.'));
        } finally {
            setSubmitting(false);
        }
    };

    // ── Repay Submit ─────────────────────────────────────────────
    const handleRepaySubmit = async (e) => {
        e.preventDefault();
        setRepayError('');
        setRepaySuccess('');
        setSubmitting(true);
        try {
            const res = await api.post(`/loans/${repayLoan.id}/repay`, {
                amount: parseFloat(repayAmount),
            });
            setRepaySuccess(`${t('common.success', 'Repayment successful!')} ${t('loans.tableRemaining')}: ${formatCurrency(res.data.remaining_loan_balance)}.`);
            await loadData();
            setTimeout(() => { setRepayLoan(null); setRepaySuccess(''); }, 1200);
        } catch (err) {
            setRepayError(err.response?.data?.message || t('loans.repayFailed'));
        } finally {
            setSubmitting(false);
        }
    };

    // ── View Schedule ────────────────────────────────────────────
    const handleViewSchedule = async (loanId) => {
        try {
            const res = await api.get(`/loans/${loanId}`);
            setViewLoan(res.data.loan);
        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    // ── File picker helpers ──────────────────────────────────────
    const handleFileAdd = (e) => {
        const files = Array.from(e.target.files);
        const newItems = files.map(f => ({ file: f, type: 'other' }));
        setUploadedFiles(prev => [...prev, ...newItems]);
        e.target.value = '';
    };

    const handleFileTypeChange = (index, newType) => {
        setUploadedFiles(prev => prev.map((item, i) => i === index ? { ...item, type: newType } : item));
    };

    const handleFileRemove = (index) => {
        setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    };

    // Loan estimate calculation (FRW)
    const calcPrincipal = parseFloat(principalAmount) || 0;
    const calcMonths    = parseInt(termMonths) || 1;
    const estRate       = 10.0;
    const estInterest   = (calcPrincipal * (estRate / 100) * (calcMonths / 12));
    const estTotal      = calcPrincipal + estInterest;
    const estMonthly    = estTotal / calcMonths;

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            {/* Header */}
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Box>
                    <Box display="flex" alignItems="center" gap={1.5}>
                        <AccountBalanceWalletIcon color="primary" sx={{ fontSize: 32 }} />
                        <Typography variant="h4" fontWeight={800}>
                            {t('loans.title', 'My Loans & Credit Facilities')}
                        </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {t('loans.subtitle', 'Request personal loan facilities, upload verification documents, inspect amortization schedules, and make repayments.')}
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => { setApplyError(''); setApplySuccess(''); setUploadedFiles([]); setApplyOpen(true); }}
                >
                    {t('loans.applyBtn', 'Apply for a Loan')}
                </Button>
            </Box>

            {/* Status Filter Chips */}
            <Box mb={3} display="flex" gap={1} flexWrap="wrap">
                {[
                    { label: t('status.all', 'All My Loans'),         value: 'all' },
                    { label: t('status.pending', 'Pending Approval'), value: 'pending' },
                    { label: t('status.active', 'Active Facilities'), value: 'active' },
                    { label: t('status.paid', 'Paid in Full'),         value: 'paid' },
                    { label: t('status.rejected', 'Rejected'),         value: 'rejected' },
                ].map((s) => (
                    <Chip
                        key={s.value}
                        label={s.label}
                        clickable
                        color={statusFilter === s.value ? 'primary' : 'default'}
                        variant={statusFilter === s.value ? 'filled' : 'outlined'}
                        onClick={() => setStatusFilter(s.value)}
                        sx={{ fontWeight: 600 }}
                    />
                ))}
            </Box>

            {/* Loans Table */}
            <Card sx={{ borderRadius: 3, position: 'relative' }}>
                {loading && (
                    <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }} />
                )}
                <TableContainer component={Paper} elevation={0}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>{t('loans.tableId', 'Loan ID')}</TableCell>
                                <TableCell>{t('loans.tableAccount', 'Disbursement Account')}</TableCell>
                                <TableCell align="right">{t('loans.tablePrincipal', 'Principal')}</TableCell>
                                <TableCell align="right">{t('loans.tableTotal', 'Total Obligation')}</TableCell>
                                <TableCell align="right">{t('loans.tableRemaining', 'Remaining Balance')}</TableCell>
                                <TableCell>{t('loans.tableTerm', 'Term / Rate')}</TableCell>
                                <TableCell>{t('loans.requestedAt', 'Requested at')}</TableCell>
                                <TableCell>{t('loans.decisionAt', 'Decision at')}</TableCell>
                                <TableCell>{t('loans.tableDocs', 'Documents')}</TableCell>
                                <TableCell>{t('loans.tableStatus', 'Status')}</TableCell>
                                <TableCell align="center">{t('loans.tableActions', 'Actions')}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading && loans.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={11} align="center" sx={{ py: 5 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : loans.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={11} align="center" sx={{ py: 5 }}>
                                        <Typography variant="body1" fontWeight={600} color="text.secondary">
                                            {t('loans.noLoansFound', 'No personal loan applications found.')}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                            {t('loans.needFunding', 'Need funding? Click "Apply for a Loan" to submit your application.')}
                                        </Typography>
                                        <Button
                                            variant="outlined"
                                            startIcon={<AddIcon />}
                                            sx={{ mt: 2 }}
                                            onClick={() => { setApplyError(''); setApplySuccess(''); setUploadedFiles([]); setApplyOpen(true); }}
                                        >
                                            {t('loans.submitFirstApp', 'Submit First Application')}
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                loans.map((loan) => (
                                    <TableRow key={loan.id} hover sx={{ opacity: loading ? 0.7 : 1 }}>
                                        <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                                            #{loan.id}
                                        </TableCell>
                                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                                            {loan.account?.account_number || 'N/A'}
                                        </TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                                            {formatCurrency(loan.principal_amount)}
                                        </TableCell>
                                        <TableCell align="right">
                                            {formatCurrency(loan.total_payable)}
                                        </TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 800, color: Number(loan.remaining_balance) > 0 ? 'error.main' : 'success.main' }}>
                                            {formatCurrency(loan.remaining_balance)}
                                        </TableCell>
                                        <TableCell>
                                            {loan.term_months} {t('loans.months', 'months')} @ {loan.interest_rate}%
                                        </TableCell>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {formatLoanDateTime(loan.requested_at, language)}
                                        </TableCell>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {formatLoanDateTime(loan.approved_at || loan.rejected_at, language)}
                                        </TableCell>
                                        <TableCell>
                                            {(loan.loan_documents?.length || 0) > 0 ? (
                                                <Chip
                                                    icon={<AttachFileIcon />}
                                                    label={`${loan.loan_documents.length}`}
                                                    size="small"
                                                    color="info"
                                                    variant="outlined"
                                                />
                                            ) : (
                                                <Typography variant="caption" color="text.disabled">—</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge status={loan.status} />
                                        </TableCell>
                                        <TableCell align="center">
                                            <Stack direction="row" spacing={1} justifyContent="center">
                                                <Button
                                                    size="small"
                                                    variant="outlined"
                                                    startIcon={<ScheduleIcon />}
                                                    onClick={() => handleViewSchedule(loan.id)}
                                                >
                                                    {t('loans.scheduleBtn', 'Schedule')}
                                                </Button>

                                                {loan.status === 'active' && Number(loan.remaining_balance) > 0 && (
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        color="success"
                                                        startIcon={<PaymentIcon />}
                                                        onClick={() => {
                                                            setRepayLoan(loan);
                                                            setRepayAmount(String(Math.min(50000, Number(loan.remaining_balance))));
                                                            setRepayError('');
                                                            setRepaySuccess('');
                                                        }}
                                                    >
                                                        {t('loans.repayBtn', 'Repay')}
                                                    </Button>
                                                )}
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Card>

            {/* ═══════════════════════════════════════════════════════════
                APPLY LOAN MODAL
            ═══════════════════════════════════════════════════════════ */}
            <Dialog open={applyOpen} onClose={() => setApplyOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle fontWeight={700}>{t('loans.applyModalTitle', 'Apply for a Loan')}</DialogTitle>
                <form onSubmit={handleApplySubmit}>
                    <DialogContent dividers>
                        {applyError && <Alert severity="error" sx={{ mb: 2 }}>{applyError}</Alert>}
                        {applySuccess && <Alert severity="success" sx={{ mb: 2 }}>{applySuccess}</Alert>}

                        {accounts.length === 0 ? (
                            <Alert severity="warning" sx={{ mb: 2 }}>
                                {t('loans.noAccountsAlert', 'You do not have any active bank accounts to receive loan disbursement funds.')}
                                <Button size="small" onClick={() => { setApplyOpen(false); navigate('/accounts'); }} sx={{ ml: 1 }}>
                                    {t('loans.openAccountBtn', 'Open Account')}
                                </Button>
                            </Alert>
                        ) : (
                            <TextField
                                select
                                fullWidth
                                label={t('loans.receivingAccount', 'Receiving Account (Disbursement Target)')}
                                value={receivingAccountId}
                                onChange={(e) => setReceivingAccountId(e.target.value)}
                                margin="normal"
                                required
                            >
                                {accounts.map((acc) => (
                                    <MenuItem key={acc.id} value={acc.id}>
                                        {acc.account_name} — {acc.account_number} ({formatCurrency(acc.balance)})
                                    </MenuItem>
                                ))}
                            </TextField>
                        )}

                        <Grid container spacing={2}>
                            <Grid item xs={6}>
                                <TextField
                                    fullWidth
                                    label={t('loans.principalAmount', 'Principal Amount (FRW)')}
                                    type="number"
                                    value={principalAmount}
                                    onChange={(e) => setPrincipalAmount(e.target.value)}
                                    margin="normal"
                                    inputProps={{ min: '10000', step: '5000' }}
                                    required
                                />
                            </Grid>
                            <Grid item xs={6}>
                                <TextField
                                    select
                                    fullWidth
                                    label={t('loans.repaymentTerm', 'Repayment Term')}
                                    value={termMonths}
                                    onChange={(e) => setTermMonths(e.target.value)}
                                    margin="normal"
                                    required
                                >
                                    <MenuItem value="3">3 {t('loans.months', 'Months')}</MenuItem>
                                    <MenuItem value="6">6 {t('loans.months', 'Months')}</MenuItem>
                                    <MenuItem value="12">12 {t('loans.months', 'Months')}</MenuItem>
                                    <MenuItem value="24">24 {t('loans.months', 'Months')}</MenuItem>
                                </TextField>
                            </Grid>
                        </Grid>

                        {/* Loan Calculator Preview */}
                        <Paper variant="outlined" sx={{ p: 2, my: 2, borderRadius: 2, bgcolor: (theme) => theme.palette.mode === 'light' ? '#f8fafc' : '#1e293b' }}>
                            <Typography variant="caption" fontWeight={700} color="text.secondary">
                                {t('loans.calcTitle', 'ESTIMATED REPAYMENT PREVIEW (10.0% P.A.)')}
                            </Typography>
                            <Box display="flex" justifyContent="space-between" mt={1}>
                                <Typography variant="body2">{t('loans.calcMonthly', 'Monthly Installment:')}</Typography>
                                <Typography variant="body2" fontWeight={800} color="primary">
                                    {formatCurrency(estMonthly)} / {t('loans.months', 'mo')}
                                </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                                <Typography variant="body2">{t('loans.calcInterest', 'Total Interest Payable:')}</Typography>
                                <Typography variant="body2" fontWeight={600}>{formatCurrency(estInterest)}</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                                <Typography variant="body2">{t('loans.calcTotal', 'Total Repayable Amount:')}</Typography>
                                <Typography variant="body2" fontWeight={800}>{formatCurrency(estTotal)}</Typography>
                            </Box>
                        </Paper>

                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label={t('loans.purposeLabel', 'Loan Purpose & Business Case')}
                            value={purpose}
                            onChange={(e) => setPurpose(e.target.value)}
                            margin="normal"
                            placeholder={t('loans.purposePlaceholder', 'e.g. Funding equipment purchase, working capital, agriculture...')}
                            required
                        />

                        {/* Supporting Documents Upload */}
                        <Box mt={2}>
                            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                                {t('loans.docsLabel', 'Supporting Documents')}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                                {t('loans.docsHelp', 'Upload relevant verification documents (National ID, pay slips, business registration). PDF, JPG, PNG — max 5 MB each.')}
                            </Typography>

                            <Button
                                variant="outlined"
                                component="label"
                                size="small"
                                startIcon={<AttachFileIcon />}
                            >
                                {t('loans.addDocsBtn', 'Add Document(s)')}
                                <input type="file" hidden multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileAdd} />
                            </Button>

                            {uploadedFiles.length > 0 && (
                                <List dense sx={{ mt: 1 }}>
                                    {uploadedFiles.map((item, i) => (
                                        <ListItem
                                            key={i}
                                            sx={{ border: 1, borderColor: 'divider', borderRadius: 1, mb: 0.5 }}
                                            secondaryAction={
                                                <IconButton size="small" color="error" onClick={() => handleFileRemove(i)}>
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            }
                                        >
                                            <ListItemIcon sx={{ minWidth: 36 }}>
                                                <InsertDriveFileIcon fontSize="small" color="primary" />
                                            </ListItemIcon>
                                            <ListItemText
                                                primary={item.file.name}
                                                secondary={formatBytes(item.file.size)}
                                                primaryTypographyProps={{ variant: 'body2', noWrap: true }}
                                                sx={{ mr: 6 }}
                                            />
                                            <TextField
                                                select
                                                size="small"
                                                value={item.type}
                                                onChange={(e) => handleFileTypeChange(i, e.target.value)}
                                                sx={{ minWidth: 160, mr: 1 }}
                                            >
                                                <MenuItem value="national_id">{t('loans.nationalId')}</MenuItem>
                                                <MenuItem value="payslip">{t('loans.payslip')}</MenuItem>
                                                <MenuItem value="employment_letter">{t('loans.employmentLetter')}</MenuItem>
                                                <MenuItem value="bank_statement">{t('loans.bankStatement')}</MenuItem>
                                                <MenuItem value="business_registration">{t('loans.businessRegistration')}</MenuItem>
                                                <MenuItem value="other">{t('loans.otherDocument')}</MenuItem>
                                            </TextField>
                                        </ListItem>
                                    ))}
                                </List>
                            )}
                        </Box>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setApplyOpen(false)}>{t('common.cancel', 'Cancel')}</Button>
                        <Button type="submit" variant="contained" disabled={submitting || accounts.length === 0}>
                            {submitting ? <CircularProgress size={20} /> : t('loans.submitAppBtn', 'Submit Application')}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* ═══════════════════════════════════════════════════════════
                REPAY MODAL
            ═══════════════════════════════════════════════════════════ */}
            <Dialog open={Boolean(repayLoan)} onClose={() => setRepayLoan(null)} maxWidth="xs" fullWidth>
                <DialogTitle fontWeight={700}>{t('loans.repayModalTitle', 'Make Loan Repayment')}</DialogTitle>
                <form onSubmit={handleRepaySubmit}>
                    <DialogContent dividers>
                        {repayError && <Alert severity="error" sx={{ mb: 2 }}>{repayError}</Alert>}
                        {repaySuccess && <Alert severity="success" sx={{ mb: 2 }}>{repaySuccess}</Alert>}

                        <Typography variant="body2" color="text.secondary" mb={1}>
                            {t('loans.outstandingBalance', 'Outstanding Balance:')}
                        </Typography>
                        <Typography variant="h4" fontWeight={800} color="error.main" mb={2}>
                            {formatCurrency(repayLoan?.remaining_balance)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                            {t('loans.debitedFrom', 'Debited from Account:')} <strong>{repayLoan?.account?.account_number}</strong>
                        </Typography>

                        <TextField
                            fullWidth
                            label={t('loans.repayAmount', 'Repayment Amount (FRW)')}
                            type="number"
                            value={repayAmount}
                            onChange={(e) => setRepayAmount(e.target.value)}
                            inputProps={{ min: '100', max: repayLoan?.remaining_balance, step: '100' }}
                            required
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setRepayLoan(null)}>{t('common.cancel', 'Cancel')}</Button>
                        <Button type="submit" variant="contained" color="success" disabled={submitting}>
                            {submitting ? <CircularProgress size={20} /> : t('loans.confirmPaymentBtn', 'Confirm Payment')}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* ═══════════════════════════════════════════════════════════
                SCHEDULE & REPAYMENT VIEWER MODAL
            ═══════════════════════════════════════════════════════════ */}
            <Dialog open={Boolean(viewLoan)} onClose={() => setViewLoan(null)} maxWidth="md" fullWidth>
                <DialogTitle fontWeight={700}>
                    Loan #{viewLoan?.id} — {t('loans.scheduleModalTitle', 'Amortization & Repayment Schedule')}
                </DialogTitle>
                <DialogContent dividers>
                    <Box display="flex" justifyContent="space-between" mb={2} flexWrap="wrap" gap={1}>
                        <Typography variant="body2">
                            {t('loans.tablePrincipal', 'Principal')}: <strong>{formatCurrency(viewLoan?.principal_amount)}</strong>
                            {' | '}{t('loans.tableTotal', 'Total Obligation')}: <strong>{formatCurrency(viewLoan?.total_payable)}</strong>
                        </Typography>
                        <Typography variant="body2">
                            {t('loans.tableRemaining', 'Remaining')}: <strong style={{ color: '#ef4444' }}>{formatCurrency(viewLoan?.remaining_balance)}</strong>
                        </Typography>
                    </Box>

                    {viewLoan?.rejection_reason && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            <strong>{t('loans.rejectionAlert', 'Application Declined:')}</strong> {viewLoan.rejection_reason}
                        </Alert>
                    )}

                    <TableContainer component={Paper} elevation={0}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>{t('loans.schedNumber', '#')}</TableCell>
                                    <TableCell>{t('loans.schedDueDate', 'Due Date')}</TableCell>
                                    <TableCell align="right">{t('loans.schedPrincipal', 'Principal')}</TableCell>
                                    <TableCell align="right">{t('loans.schedInterest', 'Interest')}</TableCell>
                                    <TableCell align="right">{t('loans.schedTotalDue', 'Total Due')}</TableCell>
                                    <TableCell align="right">{t('loans.schedPaid', 'Paid Amount')}</TableCell>
                                    <TableCell align="center">{t('common.status', 'Status')}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {viewLoan?.schedules?.map((sch) => (
                                    <TableRow key={sch.id}>
                                        <TableCell sx={{ fontWeight: 600 }}>{sch.installment_number}</TableCell>
                                        <TableCell>{sch.due_date}</TableCell>
                                        <TableCell align="right">{formatCurrency(sch.principal_amount)}</TableCell>
                                        <TableCell align="right">{formatCurrency(sch.interest_amount)}</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatCurrency(sch.total_amount)}</TableCell>
                                        <TableCell align="right" sx={{ color: 'success.main', fontWeight: 700 }}>
                                            {formatCurrency(sch.paid_amount)}
                                        </TableCell>
                                        <TableCell align="center">
                                            <StatusBadge status={sch.status} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    {/* Submitted Documents for this loan */}
                    {(viewLoan?.loan_documents?.length > 0) && (
                        <Box mt={3}>
                            <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                                {t('loans.submittedDocs', 'YOUR SUBMITTED SUPPORTING DOCUMENTS')}
                            </Typography>
                            <List dense sx={{ mt: 0.5 }}>
                                {viewLoan.loan_documents.map((doc) => (
                                    <ListItem
                                        key={doc.id}
                                        sx={{ border: 1, borderColor: 'divider', borderRadius: 2, mb: 1, p: 1.5 }}
                                        secondaryAction={
                                            <Stack direction="row" spacing={1}>
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="primary"
                                                    startIcon={<DescriptionIcon />}
                                                    onClick={() => setPreviewDoc(doc)}
                                                >
                                                    {t('common.view', 'View Document')}
                                                </Button>
                                                <Tooltip title={t('common.openNewTab', 'Open in new browser tab')}>
                                                    <IconButton
                                                        size="small"
                                                        color="primary"
                                                        href={getDocumentUrl(doc.id)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <OpenInNewIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        }
                                    >
                                        <ListItemIcon>
                                            <InsertDriveFileIcon color="primary" sx={{ fontSize: 30 }} />
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={<Typography fontWeight={700} variant="body2">{doc.document_type_label || doc.document_type}</Typography>}
                                            secondary={`${doc.original_name} ${doc.file_size ? '• ' + formatBytes(doc.file_size) : ''}`}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setViewLoan(null)}>{t('common.close', 'Close')}</Button>
                </DialogActions>
            </Dialog>

            {/* ═══════════════════════════════════════════════════════════
                IN-APP DOCUMENT VIEWER / READER MODAL
            ═══════════════════════════════════════════════════════════ */}
            <Dialog
                open={Boolean(previewDoc)}
                onClose={() => setPreviewDoc(null)}
                maxWidth="lg"
                fullWidth
            >
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
                    <Box display="flex" alignItems="center" gap={1}>
                        <DescriptionIcon color="primary" />
                        <Box>
                            <Typography variant="subtitle1" fontWeight={700}>
                                {previewDoc?.original_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {docTypeTitle(previewDoc)} {previewDoc?.file_size ? ` • ${formatBytes(previewDoc.file_size)}` : ''}
                            </Typography>
                        </Box>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1}>
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<DownloadIcon />}
                            href={getDocumentUrl(previewDoc?.id) + '&download=1'}
                        >
                            {t('common.download', 'Download')}
                        </Button>
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<OpenInNewIcon />}
                            href={getDocumentUrl(previewDoc?.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {t('common.openNewTab', 'Open in New Tab')}
                        </Button>
                        <IconButton size="small" onClick={() => setPreviewDoc(null)}>
                            <CloseIcon />
                        </IconButton>
                    </Box>
                </DialogTitle>
                <DialogContent dividers sx={{ p: 0, height: '75vh', bgcolor: (theme) => theme.palette.mode === 'light' ? '#f1f5f9' : '#0f172a' }}>
                    {previewDoc && (
                        <iframe
                            src={getDocumentUrl(previewDoc.id)}
                            title={previewDoc.original_name}
                            width="100%"
                            height="100%"
                            style={{ border: 'none', display: 'block' }}
                        />
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 1.5, justifyContent: 'flex-end' }}>
                    <Button variant="contained" onClick={() => setPreviewDoc(null)}>{t('common.doneReading', 'Close Document')}</Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
}

function docTypeTitle(doc) {
    if (!doc) return '';
    return doc.document_type_label || doc.document_type || 'Document';
}
