// Scoped appearance for SignIn and SignUp pages (does not alter Dashboard UserButton)
export const flowMindAuthAppearance = {
  layout: {
    socialButtonsPlacement: 'top',
    socialButtonsVariant: 'blockButton',
  },
  variables: {
    colorPrimary: '#8B5CF6',
    colorPrimaryForeground: '#FAFAFA',
    colorBackground: '#131316',
    colorMuted: '#151518',
    colorForeground: '#FAFAFA',
    colorMutedForeground: '#B4B4BC',
    colorNeutral: '#E4E4E7',
    colorBorder: '#36363F',
    colorInput: '#0D0D11',
    colorInputForeground: '#FAFAFA',
    colorRing: 'rgba(139, 92, 246, 0.35)',
    colorDanger: '#F43F5E',
    colorSuccess: '#34D399',
    colorShadow: '#000000',
    borderRadius: '0.625rem',
    spacingUnit: '0.9rem',
    fontFamily:
      '"Manrope Variable", "Manrope", ui-sans-serif, system-ui, sans-serif',
  },
  elements: {
    rootBox: {
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
    },
    cardBox: {
      width: '100%',
      maxWidth: '424px',
      borderRadius: '16px',
      border: '1px solid #2A2A32',
      backgroundColor: '#131316',
      boxShadow: '0 24px 64px -20px rgba(0, 0, 0, 0.82)',
      overflow: 'hidden',
    },
    card: {
      backgroundColor: '#131316',
      border: '0',
      boxShadow: 'none',
      padding: '26px 28px 22px',
      gap: '18px',
    },
    header: {
      gap: '6px',
    },
    headerTitle: {
      color: '#FAFAFA',
      fontSize: '24px',
      fontWeight: 700,
      letterSpacing: '-0.025em',
      lineHeight: 1.2,
    },
    headerSubtitle: {
      color: '#B4B4BC',
      fontSize: '14px',
      fontWeight: 400,
      lineHeight: 1.5,
    },
    socialButtons: {
      gap: '10px',
    },
    socialButtonsBlockButton: {
      minHeight: '44px',
      borderRadius: '10px',
      backgroundColor: '#18181C',
      border: '1px solid #38383F',
      color: '#E4E4E7',
      boxShadow: 'none',
      transition: 'background-color 180ms ease, border-color 180ms ease',
    },
    socialButtonsBlockButtonText: {
      color: '#E4E4E7',
      fontSize: '14px',
      fontWeight: 500,
    },
    socialButtonsIconButton: {
      minHeight: '44px',
      borderRadius: '10px',
      backgroundColor: '#18181C',
      border: '1px solid #38383F',
      color: '#E4E4E7',
      boxShadow: 'none',
    },
    socialButtonsProviderIcon__github: {
      filter: 'invert(1) brightness(1.8)',
    },
    dividerRow: {
      margin: '2px 0',
    },
    dividerLine: {
      backgroundColor: '#303036',
    },
    dividerText: {
      color: '#91919C',
      fontSize: '12px',
      fontWeight: 500,
    },
    form: {
      gap: '14px',
    },
    formFieldRow: {
      gap: '14px',
    },
    formField: {
      gap: '6px',
    },
    formFieldLabel: {
      color: '#E4E4E7',
      fontSize: '13px',
      fontWeight: 600,
    },
    formFieldAction: {
      color: '#A78BFA',
      fontSize: '13px',
      fontWeight: 500,
    },
    formFieldInput: {
      minHeight: '46px',
      borderRadius: '10px',
      backgroundColor: '#0D0D11',
      border: '1px solid #36363F',
      paddingLeft: '14px',
      paddingRight: '14px',
      color: '#FAFAFA',
      fontSize: '14.5px',
      fontWeight: 400,
      boxShadow: 'none',
    },
    formFieldInputShowPasswordButton: {
      color: '#A1A1AA',
    },
    formFieldErrorText: {
      color: '#FB7185',
      fontSize: '12.5px',
    },
    formButtonPrimary: {
      minHeight: '46px',
      marginTop: '6px',
      borderRadius: '10px',
      background: 'linear-gradient(180deg, #6366F1 0%, #7C3AED 100%)',
      border: '1px solid rgba(196, 181, 253, 0.28)',
      color: '#FAFAFA',
      fontSize: '15px',
      fontWeight: 700,
      boxShadow:
        '0 0 18px rgba(139, 92, 246, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    },
    footer: {
      backgroundColor: '#151518',
      borderTop: '1px solid #27272F',
    },
    footerAction: {
      backgroundColor: 'transparent',
      padding: '14px 20px',
    },
    footerActionText: {
      color: '#B4B4BC',
      fontSize: '13px',
      fontWeight: 400,
    },
    footerActionLink: {
      color: '#A78BFA',
      fontSize: '13px',
      fontWeight: 600,
    },
    identityPreviewText: {
      color: '#FAFAFA',
    },
    identityPreviewEditButton: {
      color: '#A78BFA',
    },
  },
}

// Existing appearance preserved for Dashboard UserButton popover
export const flowMindClerkAppearance = {
  variables: {
    colorPrimary: '#8B5CF6',
    colorPrimaryForeground: '#FAFAFA',
    colorBackground: '#131316',
    colorMuted: '#1A1A1F',
    colorForeground: '#FAFAFA',
    colorMutedForeground: '#B4B4BC',
    colorNeutral: '#E4E4E7',
    colorBorder: '#27272F',
    colorInput: '#111115',
    colorInputForeground: '#FAFAFA',
    colorRing: 'rgba(139, 92, 246, 0.35)',
    colorDanger: '#F43F5E',
    colorSuccess: '#34D399',
    colorShadow: '#000000',
    borderRadius: '0.625rem',
    fontFamily:
      '"Manrope Variable", "Manrope", ui-sans-serif, system-ui, sans-serif',
  },
  elements: {
    userButtonPopoverCard: {
      backgroundColor: '#131316',
      border: '1px solid #27272F',
      color: '#FAFAFA',
      boxShadow: '0 20px 50px -16px rgba(0, 0, 0, 0.85)',
    },
    userButtonPopoverActionButton: {
      color: '#E4E4E7',
    },
    userButtonPopoverActionButtonText: {
      color: '#E4E4E7',
    },
    userButtonPopoverFooter: {
      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    },
  },
}

// Light appearance for authenticated workspace UserButton portal (Phase 3F.7C.2)
export const flowMindClerkLightAppearance = {
  variables: {
    colorPrimary: '#4F46E5',
    colorPrimaryForeground: '#FFFFFF',
    colorBackground: '#FFFFFF',
    colorMuted: '#F1F3F7',
    colorForeground: '#18181B',
    colorMutedForeground: '#52525B',
    colorNeutral: '#18181B',
    colorBorder: '#E2E5EB',
    colorInput: '#F8F9FC',
    colorInputForeground: '#18181B',
    colorRing: 'rgba(79, 70, 229, 0.35)',
    colorDanger: '#DC2626',
    colorSuccess: '#15803D',
    colorShadow: 'rgba(24, 24, 27, 0.12)',
    borderRadius: '0.625rem',
    fontFamily:
      '"Manrope Variable", "Manrope", ui-sans-serif, system-ui, sans-serif',
  },
  elements: {
    userButtonPopoverCard: {
      backgroundColor: '#FFFFFF',
      border: '1px solid #E2E5EB',
      color: '#18181B',
      boxShadow: '0 16px 40px -12px rgba(24, 24, 27, 0.14)',
    },
    userButtonPopoverActionButton: {
      color: '#18181B',
    },
    userButtonPopoverActionButtonText: {
      color: '#18181B',
    },
    userButtonPopoverFooter: {
      borderTop: '1px solid #E2E5EB',
    },
  },
}

/**
 * Returns the workspace-scoped Clerk UserButton appearance matching the
 * resolved theme (`"light" | "dark"`). Does not affect public auth pages.
 */
export function getWorkspaceClerkAppearance(resolvedTheme) {
  return resolvedTheme === 'light'
    ? flowMindClerkLightAppearance
    : flowMindClerkAppearance
}
