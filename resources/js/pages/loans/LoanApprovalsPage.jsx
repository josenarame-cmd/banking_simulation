import React, { useState, useEffect, useRef } from 'react';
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
    Tabs,
    Tab,
    Chip,
    CircularProgress,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Alert,
    LinearProgress,
    Stack,
    Divider,
    IconButton,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Tooltip,
} from '@mui/material';

import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ScheduleIcon from '@mui/icons-material/Schedule';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import LockIcon from '@mui/icons-material/Lock';
import GavelIcon from '@mui/icons-material/Gavel';
import DescriptionIcon from '@mui/icons-material/Description';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';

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

export default function LoanApprovalsPage() {
    const { user, loading: authLoading } = useAuth();
    const { t, formatCurrency, language } = useLanguage();
    const navigate = useNavigate();

    const isAdmin   = user?.role === 'admin';
    const isOfficer = user?.role === 'officer';

    // Status filter chip
    const [statusFilter, setStatusFilter] = useState('all');

    const [loans, setLoans]     = useState([]);
    const [loading, setLoading] = useState(true);
    const loanRequestInFlight = useRef(false);

    // ── Review Modal (details + docs + decision) ──────────────────
    const [reviewLoan, setReviewLoan]           = useState(null);
    const [reviewLoading, setReviewLoading]     = useState(false);
    const [approveNotes, setApproveNotes]       = useState('');
    const [rejectReason, setRejectReason]       = useState('');
    const [actionTab, setActionTab]             = useState(0); // 0=approve 1=reject
    const [actionError, setActionError]         = useState('');
    const [actionSuccess, setActionSuccess]     = useState('');
    const [actionSubmitting, setActionSubmitting] = useState(false);

    // ── Schedule Viewer ───────────────────────────────────────────
    const [viewLoan, setViewLoan]               = useState(null);
    const [scheduleLoading, setScheduleLoading] = useState(false);

    // ── Document In-App Reader Modal ──────────────────────────────
    const [previewDoc, setPreviewDoc]           = useState(null);

    const getDocumentUrl = (docId) => {
        if (!docId) return '';
        const token = localStorage.getItem('banking_token') || '';
        const isSubfolder = window.location.pathname.startsWith('/banking/public');
        const base = isSubfolder ? '/banking/public/api' : '/api';
        return `${base}/loan-documents/${docId}/view?token=${encodeURIComponent(token)}`;
    };

    // ── Load All System Loans ─────────────────────────────────────
    const loadData = async (silent = false) => {
        if (loanRequestInFlight.current) return;

        loanRequestInFlight.current = true;
        if (!silent) setLoading(true);
        try {
            const res = await api.get('/loans', {
                params: statusFilter !== 'all' ? { status: statusFilter } : {}
            });
            let list = res.data.data || [];
            if (statusFilter !== 'all') {
                list = list.filter(l => l.status === statusFilter);
            }
            setLoans(list);
        } catch (err) {
            console.error('Failed to load loans:', err);
        } finally {
            loanRequestInFlight.current = false;
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        if (authLoading) return;
        loadData();
    }, [user, statusFilter]);

    // ── Background Poller for Incoming Submissions ────────────────
    useEffect(() => {
        if (!user) return;
        let active = true;
        let pollId;
        const poll = async () => {
            await loadData(true);
            if (active) pollId = setTimeout(poll, 30000);
        };
        pollId = setTimeout(poll, 30000);
        return () => {
            active = false;
            clearTimeout(pollId);
        };
    }, [user, statusFilter]);

    // ── Open Review Modal ────────────────────────────────────────
    const handleOpenReview = async (loanId) => {
        setReviewLoading(true);
        setActionError('');
        setActionSuccess('');
        setApproveNotes('');
        setRejectReason('');
        setActionTab(0);
        try {
            const res = await api.get(`/loans/${loanId}`);
            setReviewLoan(res.data.loan);
        } catch (err) {
            alert(t('loanApprovals.loadFailed') + ' ' + (err.response?.data?.message || err.message));
        } finally {
            setReviewLoading(false);
        }
    };

    // ── Approve ──────────────────────────────────────────────────
    const handleApproveLoan = async () => {
        if (!window.confirm(t('loanApprovals.confirmApprove'))) return;
        setActionSubmitting(true);
        setActionError('');
        setActionSuccess('');
        try {
            const response = await api.post(`/loans/${reviewLoan.id}/approve`, { notes: approveNotes });
            const decidedLoan = { ...reviewLoan, ...response.data.loan };
            setActionSuccess(t('loanApprovals.approveSuccess'));
            setReviewLoan(decidedLoan);
            setLoans((current) => {
                const updated = current.map((loan) => loan.id === decidedLoan.id ? { ...loan, ...decidedLoan } : loan);
                if (statusFilter !== 'all' && decidedLoan.status !== statusFilter) {
                    return updated.filter((loan) => loan.id !== decidedLoan.id);
                }
                return current.some((loan) => loan.id === decidedLoan.id) ? updated : [decidedLoan, ...updated];
            });
            void loadData(true);
        } catch (err) {
            setActionError(err.response?.data?.message || t('loanApprovals.approvalFailed'));
        } finally {
            setActionSubmitting(false);
        }
    };

    // ── Reject ───────────────────────────────────────────────────
    const handleRejectLoan = async () => {
        if (!rejectReason.trim()) {
            setActionError(t('loanApprovals.rejectReasonRequired'));
            return;
        }
        if (!window.confirm(t('loanApprovals.confirmReject'))) return;
        setActionSubmitting(true);
        setActionError('');
        setActionSuccess('');
        try {
            const response = await api.post(`/loans/${reviewLoan.id}/reject`, { reason: rejectReason });
            const decidedLoan = { ...reviewLoan, ...response.data.loan };
            setActionSuccess(t('loanApprovals.rejectSuccess'));
            setReviewLoan(decidedLoan);
            setLoans((current) => {
                const updated = current.map((loan) => loan.id === decidedLoan.id ? { ...loan, ...decidedLoan } : loan);
                if (statusFilter !== 'all' && decidedLoan.status !== statusFilter) {
                    return updated.filter((loan) => loan.id !== decidedLoan.id);
                }
                return current.some((loan) => loan.id === decidedLoan.id) ? updated : [decidedLoan, ...updated];
            });
            void loadData(true);
        } catch (err) {
            setActionError(err.response?.data?.message || t('loanApprovals.rejectFailed'));
        } finally {
            setActionSubmitting(false);
        }
    };

    // ── View Schedule ────────────────────────────────────────────
    const handleViewSchedule = async (loanId) => {
        setScheduleLoading(true);
        try {
            const res = await api.get(`/loans/${loanId}`);
            setViewLoan(res.data.loan);
        } catch (err) {
            alert(t('loanApprovals.scheduleLoadFailed') + ' ' + (err.response?.data?.message || err.message));
        } finally {
            setScheduleLoading(false);
        }
    };

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            {/* Header */}
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Box>
                    <Box display="flex" alignItems="center" gap={1.5}>
                        <AssignmentTurnedInIcon color="primary" sx={{ fontSize: 32 }} />
                        <Typography variant="h4" fontWeight={800}>
                            {t('loanApprovals.title')}
                        </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {isAdmin
                            ? t('loanApprovals.subtitleAdmin')
                            : t('loanApprovals.subtitleOfficer')}
                    </Typography>
                </Box>
            </Box>

            {/* Officer read-only notice */}
            {isOfficer && (
                <Alert severity="info" icon={<LockIcon />} sx={{ mb: 2.5 }}>
                    {t('loanApprovals.officerNotice')}
                </Alert>
            )}

            {/* Status Filter Chips */}
            <Box mb={3} display="flex" gap={1} flexWrap="wrap">
                {[
                    { label: t('loanApprovals.filterAll'), value: 'all' },
                    { label: t('loanApprovals.filterPending'), value: 'pending' },
                    { label: t('loanApprovals.filterActive'), value: 'active' },
                    { label: t('loanApprovals.filterPaid'), value: 'paid' },
                    { label: t('loanApprovals.filterRejected'), value: 'rejected' },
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
                                <TableCell>{t('loans.tableId')}</TableCell>
                                <TableCell>{t('common.applicant')}</TableCell>
                                <TableCell>{t('loans.tableAccount')}</TableCell>
                                <TableCell align="right">{t('loans.tablePrincipal')}</TableCell>
                                <TableCell align="right">{t('loans.tableTotal')}</TableCell>
                                <TableCell align="right">{t('loans.tableRemaining')}</TableCell>
                                <TableCell>{t('loans.tableTerm')}</TableCell>
                                <TableCell>{t('loans.requestedAt')}</TableCell>
                                <TableCell>{t('loans.decisionAt')}</TableCell>
                                <TableCell>{t('loans.tableDocs')}</TableCell>
                                <TableCell>{t('common.status')}</TableCell>
                                <TableCell align="center">{t('common.actions')}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading && loans.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={12} align="center" sx={{ py: 5 }}>
                                        <CircularProgress size={32} />
                                    </TableCell>
                                </TableRow>
                            ) : loans.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={12} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        {t('loans.noLoansFound')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                loans.map((loan) => (
                                    <TableRow key={loan.id} hover sx={{ opacity: loading ? 0.7 : 1 }}>
                                        <TableCell sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                                            #{loan.id}
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={600}>
                                                {loan.user?.name || 'N/A'}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {loan.user?.email || ''}
                                            </Typography>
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
                                            {loan.term_months} {t('loans.months')} @ {loan.interest_rate}%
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
                                                    label={`${loan.loan_documents.length} doc${loan.loan_documents.length > 1 ? 's' : ''}`}
                                                    size="small"
                                                    color="info"
                                                    variant="outlined"
                                                />
                                            ) : (
                                                <Typography variant="caption" color="text.disabled">{t('loans.noDocs')}</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge status={loan.status} />
                                        </TableCell>
                                        <TableCell align="center">
                                            <Stack direction="row" spacing={1} justifyContent="center">
                                                <Tooltip title={t('loans.scheduleModalTitle')}>
                                                    <Button
                                                        size="small"
                                                        variant="text"
                                                        startIcon={<ScheduleIcon />}
                                                        onClick={() => handleViewSchedule(loan.id)}
                                                    >
                                                        {t('loans.scheduleBtn')}
                                                    </Button>
                                                </Tooltip>

                                                <Button
                                                    size="small"
                                                    variant={loan.status === 'pending' ? 'contained' : 'outlined'}
                                                    color={isAdmin && loan.status === 'pending' ? 'primary' : 'inherit'}
                                                    startIcon={isAdmin ? <GavelIcon /> : <VisibilityIcon />}
                                                    onClick={() => handleOpenReview(loan.id)}
                                                >
                                                    {loan.status === 'pending'
                                                        ? (isAdmin ? t('loanApprovals.reviewDecideBtn') : t('loanApprovals.reviewReadOnlyBtn'))
                                                        : t('common.details')}
                                                </Button>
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
                SUBMISSION REVIEW MODAL (Admin: approve/reject | Officer: read-only)
            ═══════════════════════════════════════════════════════════ */}
            <Dialog open={Boolean(reviewLoan)} onClose={() => setReviewLoan(null)} maxWidth="md" fullWidth>
                <DialogTitle fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {isAdmin ? <GavelIcon color="warning" /> : <VisibilityIcon color="info" />}
                    {t('loanApprovals.reviewModalTitle')} #{reviewLoan?.id} — {isAdmin ? t('loanApprovals.reviewSubmission') : t('common.details')}
                    {isOfficer && (
                        <Chip icon={<LockIcon />} label={t('common.readOnly')} size="small" color="info" sx={{ ml: 'auto' }} />
                    )}
                </DialogTitle>
                <DialogContent dividers>
                    {actionError && <Alert severity="error" sx={{ mb: 2 }}>{actionError}</Alert>}
                    {actionSuccess && <Alert severity="success" sx={{ mb: 2 }}>{actionSuccess}</Alert>}

                    {/* ── Summary ── */}
                    <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                        {t('loanApprovals.appDetailsTitle')}
                    </Typography>
                    <Grid container spacing={2} sx={{ mb: 2 }}>
                        <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary">{t('common.applicant')}</Typography>
                            <Typography fontWeight={700}>{reviewLoan?.user?.name || 'N/A'}</Typography>
                            <Typography variant="caption">{reviewLoan?.user?.email || ''}</Typography>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary">{t('loans.tablePrincipal')}</Typography>
                            <Typography fontWeight={700} color="primary">
                                {formatCurrency(reviewLoan?.principal_amount || 0)}
                            </Typography>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary">{t('loans.tableTerm')}</Typography>
                            <Typography fontWeight={700}>{reviewLoan?.term_months} {t('loans.months')} @ {reviewLoan?.interest_rate}%</Typography>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary">{t('common.status')}</Typography>
                            <Box mt={0.5}><StatusBadge status={reviewLoan?.status} /></Box>
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant="caption" color="text.secondary">{t('loans.purposeLabel')}</Typography>
                            <Typography sx={{ bgcolor: 'action.hover', p: 1.5, borderRadius: 1.5, mt: 0.5 }}>
                                {reviewLoan?.purpose || t('loans.noPurpose')}
                            </Typography>
                        </Grid>
                        {reviewLoan?.rejection_reason && (
                            <Grid item xs={12}>
                                <Alert severity="error">
                                    <strong>{t('loans.rejectionAlert')}</strong> {reviewLoan.rejection_reason}
                                </Alert>
                            </Grid>
                        )}
                    </Grid>

                    <Divider sx={{ my: 2 }} />

                    {/* ── Client Documents ── */}
                    <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                        {t('loanApprovals.clientDocsTitle')} ({reviewLoan?.loan_documents?.length || 0})
                    </Typography>
                    {(!reviewLoan?.loan_documents || reviewLoan.loan_documents.length === 0) ? (
                        <Alert severity="warning" sx={{ mb: 2 }}>
                            {t('loanApprovals.noDocsAlert')}
                        </Alert>
                    ) : (
                        <List dense sx={{ mb: 2 }}>
                            {reviewLoan.loan_documents.map((doc) => (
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
                                                {t('common.readDocument')}
                                            </Button>
                                            <Tooltip title={t('common.openNewTab')}>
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
                                        <InsertDriveFileIcon color="primary" sx={{ fontSize: 32 }} />
                                    </ListItemIcon>
                                    <ListItemText
                                        primary={
                                            <Typography fontWeight={700} variant="body1">
                                                {doc.document_type_label || doc.document_type}
                                            </Typography>
                                        }
                                        secondary={`${doc.original_name} ${doc.file_size ? '• ' + formatBytes(doc.file_size) : ''}`}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    )}

                    {/* ── Admin Decision Box ── */}
                    {isAdmin && reviewLoan?.status === 'pending' && (
                        <Paper variant="outlined" sx={{ p: 2.5, my: 2, borderRadius: 2, bgcolor: (theme) => theme.palette.mode === 'light' ? '#f8fafc' : '#1e293b' }}>
                            <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5} flexWrap="wrap" gap={1}>
                                <Box>
                                    <Typography variant="subtitle2" fontWeight={800}>
                                        {t('loanApprovals.adminDecisionTitle')}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {t('loanApprovals.adminDecisionHelp')}
                                    </Typography>
                                </Box>
                                <Tabs value={actionTab} onChange={(_, v) => setActionTab(v)} sx={{ minHeight: 36 }}>
                                    <Tab label={t('loanApprovals.tabApprove')} sx={{ minHeight: 36, fontWeight: 700 }} />
                                    <Tab label={t('loanApprovals.tabReject')} sx={{ minHeight: 36, fontWeight: 700, color: 'error.main' }} />
                                </Tabs>
                            </Box>

                            <Divider sx={{ my: 1.5 }} />

                            {actionTab === 0 && (
                                <Box>
                                    <Alert severity="success" sx={{ mb: 2 }}>
                                        <strong>{t('loans.receivingAccount')}:</strong> {t('loanApprovals.disburseTargetAlert')} (<strong>{formatCurrency(reviewLoan?.principal_amount || 0)}</strong> &rarr; <strong>{reviewLoan?.account?.account_number}</strong>).
                                    </Alert>
                                    <TextField
                                        fullWidth
                                        multiline
                                        rows={2}
                                        label={t('loanApprovals.reviewNotesLabel')}
                                        value={approveNotes}
                                        onChange={(e) => setApproveNotes(e.target.value)}
                                        placeholder={t('loanApprovals.reviewNotesPlaceholder')}
                                        sx={{ mb: 2 }}
                                    />
                                    <Button
                                        variant="contained"
                                        color="success"
                                        size="large"
                                        startIcon={actionSubmitting ? <CircularProgress size={18} color="inherit" /> : <CheckCircleOutlineIcon />}
                                        onClick={handleApproveLoan}
                                        disabled={actionSubmitting}
                                    >
                                        {t('loanApprovals.approveAndDisburseBtn')} ({formatCurrency(reviewLoan?.principal_amount || 0)})
                                    </Button>
                                </Box>
                            )}

                            {actionTab === 1 && (
                                <Box>
                                    <Alert severity="warning" sx={{ mb: 2 }}>
                                        {t('loanApprovals.rejectWarningAlert')}
                                    </Alert>
                                    <TextField
                                        fullWidth
                                        multiline
                                        rows={3}
                                        label={t('loanApprovals.rejectReasonLabel')}
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                        placeholder={t('loanApprovals.rejectReasonPlaceholder')}
                                        sx={{ mb: 2 }}
                                        required
                                    />
                                    <Button
                                        variant="contained"
                                        color="error"
                                        size="large"
                                        startIcon={actionSubmitting ? <CircularProgress size={18} color="inherit" /> : null}
                                        onClick={handleRejectLoan}
                                        disabled={actionSubmitting}
                                    >
                                        {t('loanApprovals.confirmRejectBtn')}
                                    </Button>
                                </Box>
                            )}
                        </Paper>
                    )}

                    {/* Officer notice */}
                    {isOfficer && (
                        <>
                            <Divider sx={{ my: 2 }} />
                            <Alert severity="info" icon={<LockIcon />}>
                                {t('loanApprovals.officerCompleteNotice')}
                            </Alert>
                        </>
                    )}

                    {/* Decided Banner */}
                    {isAdmin && reviewLoan?.status !== 'pending' && (
                        <>
                            <Divider sx={{ my: 2 }} />
                            <Alert severity={reviewLoan?.status === 'active' ? 'success' : 'warning'}>
                                {t('loanApprovals.alreadyDecidedAlert')} ({reviewLoan?.status})
                                {reviewLoan?.approved_at && ` — ${t('loans.approvedAt')}: ${formatLoanDateTime(reviewLoan.approved_at, language)}`}
                                {reviewLoan?.rejected_at && ` — ${t('loans.rejectedAt')}: ${formatLoanDateTime(reviewLoan.rejected_at, language)}`}
                            </Alert>
                        </>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setReviewLoan(null)}>{t('common.close')}</Button>
                </DialogActions>
            </Dialog>

            {/* ═══════════════════════════════════════════════════════════
                SCHEDULE MODAL
            ═══════════════════════════════════════════════════════════ */}
            <Dialog open={Boolean(viewLoan)} onClose={() => setViewLoan(null)} maxWidth="md" fullWidth>
                <DialogTitle fontWeight={700}>
                    {t('loans.scheduleModalTitle')} #{viewLoan?.id}
                </DialogTitle>
                <DialogContent dividers>
                    <Box display="flex" justifyContent="space-between" mb={2} flexWrap="wrap" gap={1}>
                        <Typography variant="body2">
                            {t('loans.tablePrincipal')}: <strong>{formatCurrency(viewLoan?.principal_amount || 0)}</strong>
                            {' | '}{t('loans.tableTotal')}: <strong>{formatCurrency(viewLoan?.total_payable || 0)}</strong>
                        </Typography>
                        <Typography variant="body2">
                            {t('loans.tableRemaining')}: <strong style={{ color: '#ef4444' }}>{formatCurrency(viewLoan?.remaining_balance || 0)}</strong>
                        </Typography>
                    </Box>

                    <TableContainer component={Paper} elevation={0}>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>{t('loans.schedNumber')}</TableCell>
                                    <TableCell>{t('loans.schedDueDate')}</TableCell>
                                    <TableCell align="right">{t('loans.schedPrincipal')}</TableCell>
                                    <TableCell align="right">{t('loans.schedInterest')}</TableCell>
                                    <TableCell align="right">{t('loans.schedTotalDue')}</TableCell>
                                    <TableCell align="right">{t('loans.schedPaid')}</TableCell>
                                    <TableCell align="center">{t('loans.schedStatus')}</TableCell>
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
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setViewLoan(null)}>{t('common.close')}</Button>
                </DialogActions>
            </Dialog>

            {/* ═══════════════════════════════════════════════════════════
                IN-APP DOCUMENT VIEWER DIALOG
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
                                Document Category: <strong>{previewDoc?.document_type_label || previewDoc?.document_type}</strong>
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
                            {t('common.download')}
                        </Button>
                        <Button
                            variant="outlined"
                            size="small"
                            startIcon={<OpenInNewIcon />}
                            href={getDocumentUrl(previewDoc?.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {t('common.openNewTab')}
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
                <DialogActions sx={{ p: 1.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ pl: 1 }}>
                        Examine all pages carefully to verify identity, financial standing, and authenticity.
                    </Typography>
                    <Stack direction="row" spacing={1}>
                        {isAdmin && reviewLoan?.status === 'pending' && (
                            <>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    onClick={() => {
                                        setPreviewDoc(null);
                                        setActionTab(1);
                                    }}
                                >
                                    {t('loanApprovals.tabReject').replace('❌ ', '')}
                                </Button>
                                <Button
                                    variant="contained"
                                    color="success"
                                    size="small"
                                    startIcon={<CheckCircleOutlineIcon />}
                                    onClick={() => {
                                        setPreviewDoc(null);
                                        setActionTab(0);
                                    }}
                                >
                                    {t('loanApprovals.approveAndDisburseBtn')}
                                </Button>
                            </>
                        )}
                        <Button variant="outlined" onClick={() => setPreviewDoc(null)}>{t('common.doneReading')}</Button>
                    </Stack>
                </DialogActions>
            </Dialog>
        </Container>
    );
}

