import { useEffect } from 'react';
import { Text, TextInput } from 'react-native';
import { colors } from '../config/theme';

/**
 * GlobalStyles sets app-wide default styles for core primitives
 * without requiring per-screen overrides.
 * - Text: default color -> colors.textPrimary (#000000)
 * - TextInput: default text color -> colors.textPrimary, placeholder -> colors.gray500
 */
export default function GlobalStyles() {
  useEffect(() => {
    // Ensure defaultProps objects exist
    // Text defaults
    // Set a default text color while preserving any existing default styles
    // Note: component-level styles still override these defaults
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    if (Text.defaultProps == null) Text.defaultProps = {};
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const existingTextStyle = Text.defaultProps.style;
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    Text.defaultProps.style = existingTextStyle
      ? Array.isArray(existingTextStyle)
        ? [...existingTextStyle, { color: colors.textPrimary }]
        : [existingTextStyle, { color: colors.textPrimary }]
      : { color: colors.textPrimary };

    // TextInput defaults
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    if (TextInput.defaultProps == null) TextInput.defaultProps = {};
    // Set default placeholder color if not explicitly provided
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    if (TextInput.defaultProps.placeholderTextColor == null) {
      // Use gray500 (alias of textSecondary)
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      TextInput.defaultProps.placeholderTextColor = colors.gray500;
    }
    // Merge/append default text color for inputs
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const existingInputStyle = TextInput.defaultProps.style;
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    TextInput.defaultProps.style = existingInputStyle
      ? Array.isArray(existingInputStyle)
        ? [...existingInputStyle, { color: colors.textPrimary }]
        : [existingInputStyle, { color: colors.textPrimary }]
      : { color: colors.textPrimary };
  }, []);

  return null;
}
