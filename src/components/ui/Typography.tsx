import React from 'react';
import { Text, TextStyle } from 'react-native';
import { colors, typography } from '../../config/theme';

interface TypographyProps {
  children: React.ReactNode;
  variant?: 'largeTitle' | 'title1' | 'title2' | 'title3' | 'headline' | 'body' | 'body1' | 'body2' | 'callout' | 'subhead' | 'footnote' | 'caption1' | 'caption2' | 'button';
  color?: string;
  style?: TextStyle | TextStyle[];
  numberOfLines?: number;
  textAlign?: 'left' | 'center' | 'right';
}

export default function Typography({
  children,
  variant = 'body',
  color,
  style,
  numberOfLines,
  textAlign = 'left',
}: TypographyProps) {
  const getVariantStyle = (): TextStyle => {
    const variantStyles = {
      largeTitle: {
        ...typography.largeTitle,
        color: color || colors.textPrimary,
      },
      title1: {
        ...typography.title1,
        color: color || colors.textPrimary,
      },
      title2: {
        ...typography.title2,
        color: color || colors.textPrimary,
      },
      title3: {
        ...typography.title3,
        color: color || colors.textPrimary,
      },
      headline: {
        ...typography.headline,
        color: color || colors.textPrimary,
      },
      body: {
        ...typography.body,
        color: color || colors.textPrimary,
      },
      body1: {
        ...typography.body,
        color: color || colors.textPrimary,
      },
      body2: {
        ...typography.body,
        color: color || colors.textPrimary,
      },
      callout: {
        ...typography.callout,
        color: color || colors.textPrimary,
      },
      subhead: {
        ...typography.subhead,
        color: color || colors.textPrimary,
      },
      footnote: {
        ...typography.footnote,
        color: color || colors.textSecondary,
      },
      caption1: {
        ...typography.caption1,
        color: color || colors.textSecondary,
      },
      caption2: {
        ...typography.caption2,
        color: color || colors.textSecondary,
      },
      button: {
        fontFamily: typography.fontFamily.system,
        fontSize: typography.fontSize.body,
        fontWeight: typography.fontWeight.semibold,
        color: color || colors.primary,
      },
    };

    return {
      ...variantStyles[variant],
      textAlign,
    };
  };

  return (
    <Text
      style={[getVariantStyle(), style]}
      numberOfLines={numberOfLines}
    >
      {children}
    </Text>
  );
}

// Convenience components for common typography patterns
export const LargeTitle = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="largeTitle" {...props} />
);

export const Title1 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="title1" {...props} />
);

export const Title2 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="title2" {...props} />
);

export const Title3 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="title3" {...props} />
);

export const Headline = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="headline" {...props} />
);

export const BodyText = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="body" {...props} />
);

export const Callout = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="callout" {...props} />
);

export const Subhead = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="subhead" {...props} />
);

export const Footnote = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="footnote" {...props} />
);

export const Caption1 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="caption1" {...props} />
);

export const Caption2 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="caption2" {...props} />
);

export const ButtonText = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="button" {...props} />
);

// Legacy support
export const Heading1 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="title1" {...props} />
);

export const Heading2 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="title2" {...props} />
);

export const Heading3 = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="title3" {...props} />
);

export const CaptionText = (props: Omit<TypographyProps, 'variant'>) => (
  <Typography variant="footnote" {...props} />
);
