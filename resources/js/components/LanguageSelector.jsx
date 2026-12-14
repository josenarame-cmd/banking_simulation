import React, { useState } from 'react';
import {
    Button,
    Menu,
    MenuItem,
    ListItemIcon,
    ListItemText,
    Typography,
    Box,
    Chip,
} from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';
import CheckIcon from '@mui/icons-material/Check';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';

export default function LanguageSelector({ variant = 'text', size = 'small', showLabel = true }) {
    const { language, setLanguage, t } = useLanguage();
    const [anchorEl, setAnchorEl] = useState(null);
    const open = Boolean(anchorEl);

    const handleClick = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleSelect = (langCode) => {
        setLanguage(langCode);
        handleClose();
    };

    const currentLang = LANGUAGES.find(l => l.code === language) || LANGUAGES[0];

    return (
        <Box display="inline-flex" alignItems="center">
            <Button
                variant={variant}
                size={size}
                onClick={handleClick}
                startIcon={<LanguageIcon fontSize="small" />}
                endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    color: 'inherit',
                    px: 1.5,
                }}
            >
                <Box component="span" sx={{ mr: 0.5, fontSize: '1.1rem' }}>
                    {currentLang.flag}
                </Box>
                {showLabel ? (
                    <Typography variant="body2" fontWeight={600} sx={{ display: { xs: 'none', sm: 'inline' } }}>
                        {currentLang.label}
                    </Typography>
                ) : (
                    <Typography variant="body2" fontWeight={700}>
                        {currentLang.short}
                    </Typography>
                )}
            </Button>

            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                PaperProps={{
                    elevation: 4,
                    sx: {
                        borderRadius: 2.5,
                        minWidth: 180,
                        mt: 1,
                        p: 0.5,
                    }
                }}
            >
                <Box sx={{ px: 2, py: 1 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                        {t('common.selectLanguage', 'SELECT LANGUAGE')}
                    </Typography>
                </Box>

                {LANGUAGES.map((lang) => {
                    const isSelected = lang.code === language;
                    return (
                        <MenuItem
                            key={lang.code}
                            onClick={() => handleSelect(lang.code)}
                            selected={isSelected}
                            sx={{
                                borderRadius: 1.5,
                                my: 0.25,
                                fontWeight: isSelected ? 700 : 500,
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 32, fontSize: '1.25rem' }}>
                                {lang.flag}
                            </ListItemIcon>
                            <ListItemText
                                primary={lang.label}
                                secondary={lang.code === 'rw' ? 'Kinyarwanda' : (lang.code === 'fr' ? 'French' : 'English')}
                                primaryTypographyProps={{ variant: 'body2', fontWeight: isSelected ? 700 : 500 }}
                                secondaryTypographyProps={{ variant: 'caption', fontSize: '0.7rem' }}
                            />
                            {isSelected && (
                                <CheckIcon fontSize="small" color="primary" sx={{ ml: 1 }} />
                            )}
                        </MenuItem>
                    );
                })}
            </Menu>
        </Box>
    );
}
