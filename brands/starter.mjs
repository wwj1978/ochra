// Neutral starter brand. Copy it, rename it, change the colours.
// Role values are palette names or #rrggbb. Run `ochra brand` after editing.
export default {
  name: 'starter',
  defaultMode: 'light',
  palette: {
    white: '#ffffff', ink: '#0b0b0d',
    'grey-50': '#f6f6f7', 'grey-100': '#ececee', 'grey-200': '#dcdde0', 'grey-300': '#b9bbc1',
    'grey-500': '#6e717b', 'grey-700': '#42454d', 'grey-800': '#2c2f35', 'grey-850': '#1f2126', 'grey-900': '#15161a',
    'blue-300': '#9cc2ee', 'blue-600': '#1a529a', 'blue-700': '#163f7a',
  },
  light: {
    bg: 'white', surface: 'grey-50', 'surface-2': 'grey-100', fg: 'ink', 'fg-muted': 'grey-700',
    border: 'grey-500', line: 'grey-200',
    accent: 'blue-700', 'accent-edge': 'blue-700', 'on-accent': 'white', 'accent-ink': 'blue-700',
    signature: 'blue-600', focus: 'blue-600',
    'inverse-bg': 'ink', 'inverse-fg': 'grey-50',
  },
  dark: {
    bg: 'ink', surface: 'grey-900', 'surface-2': 'grey-850', fg: 'grey-50', 'fg-muted': 'grey-300',
    border: 'grey-500', line: 'grey-800',
    accent: 'blue-300', 'accent-edge': 'blue-300', 'on-accent': 'ink', 'accent-ink': 'blue-300',
    signature: 'blue-300', focus: 'blue-300',
    'inverse-bg': 'grey-50', 'inverse-fg': 'ink',
  },
  shape: { radius: '6px', 'radius-sm': '4px' },
  type: {
    'font-display': 'var(--ochra-family-grotesk)', 'font-text': 'var(--ochra-family-grotesk)',
    'display-weight': '700', 'display-stretch': '100%', 'display-case': 'none', 'display-tracking': '-0.02em',
  },
};
