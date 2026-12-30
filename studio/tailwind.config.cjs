const colors = ['surface', 'surface-raised', 'stage', 'primary-glow', 'lavender', 'gold', 'trail', 'success', 'tile', 'tile-edge', 'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'destructive-foreground', 'border', 'input', 'ring', 'ring-offset-background', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground', 'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring'];

module.exports = {
  content: ['./index.html', './src/**/*.{tsx,ts}'],
  theme: { extend: {
    colors: Object.fromEntries(colors.map(name => [name, `var(--color-${name})`])),
    fontFamily: { display: ['var(--font-display)'], mono: ['var(--font-mono)'] },
  } },
};
