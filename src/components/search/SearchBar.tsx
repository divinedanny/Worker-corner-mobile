/**
 * WorkersCorner - SearchBar Component
 * Text input with search icon, clear button, filter button,
 * map/list toggle, and recent searches dropdown
 */

import React, {useState, useCallback, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Keyboard,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {Colors} from '@constants/colors';
import {Spacing, Shadows} from '@constants/spacing';
import {FontSize, FontWeight} from '@constants/typography';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ViewMode = 'map' | 'list';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  viewMode: ViewMode;
  onToggleViewMode: (mode: ViewMode) => void;
  onFilterPress: () => void;
  onSubmit?: () => void;
  placeholder?: string;
  filterCount?: number;
}

const RECENT_SEARCHES_KEY = '@wc_recent_searches';
const MAX_RECENT = 5;

const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  viewMode,
  onToggleViewMode,
  onFilterPress,
  onSubmit,
  placeholder = 'Search by profession or skill...',
  filterCount = 0,
}) => {
  const colors = Colors.light;
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showRecents, setShowRecents] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // Load recent searches from storage
  useEffect(() => {
    const loadRecentSearches = async () => {
      try {
        const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
        if (stored) {
          setRecentSearches(JSON.parse(stored));
        }
      } catch {
        // Silently fail
      }
    };
    loadRecentSearches();
  }, []);

  // Save a search term to recent searches
  const saveSearch = useCallback(async (term: string) => {
    if (!term.trim()) return;
    try {
      const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      const existing: string[] = stored ? JSON.parse(stored) : [];
      const updated = [
        term.trim(),
        ...existing.filter(s => s.toLowerCase() !== term.trim().toLowerCase()),
      ].slice(0, MAX_RECENT);
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      setRecentSearches(updated);
    } catch {
      // Silently fail
    }
  }, []);

  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();
    saveSearch(value);
    setShowRecents(false);
    onSubmit?.();
  }, [value, onSubmit, saveSearch]);

  const handleRecentPress = useCallback(
    (term: string) => {
      onChangeText(term);
      setShowRecents(false);
      onSubmit?.();
    },
    [onChangeText, onSubmit],
  );

  const handleClearRecent = useCallback(
    async (term: string, e: any) => {
      e.stopPropagation();
      const updated = recentSearches.filter(s => s !== term);
      setRecentSearches(updated);
      try {
        await AsyncStorage.setItem(
          RECENT_SEARCHES_KEY,
          JSON.stringify(updated),
        );
      } catch {
        // Silently fail
      }
    },
    [recentSearches],
  );

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    if (value.length === 0 && recentSearches.length > 0) {
      setShowRecents(true);
    }
  }, [value, recentSearches]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    // Delay hiding recents to allow taps
    setTimeout(() => setShowRecents(false), 200);
  }, []);

  return (
    <View style={styles.container}>
      {/* Main search bar */}
      <View
        style={[
          styles.searchRow,
          {
            backgroundColor: colors.surface,
            borderColor: isFocused ? colors.primary : colors.border,
          },
        ]}>
        <Icon name="magnify" size={20} color={colors.gray400} />
        <TextInput
          ref={inputRef}
          style={[styles.input, {color: colors.textPrimary}]}
          placeholder={placeholder}
          placeholderTextColor={colors.gray400}
          value={value}
          onChangeText={text => {
            onChangeText(text);
            setShowRecents(text.length === 0 && recentSearches.length > 0);
          }}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={handleSubmit}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {/* Clear button */}
        {value.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              onChangeText('');
              setShowRecents(recentSearches.length > 0);
            }}
            style={styles.iconBtn}>
            <Icon name="close-circle" size={20} color={colors.gray400} />
          </TouchableOpacity>
        )}

        {/* Filter button */}
        <TouchableOpacity
          onPress={onFilterPress}
          style={[styles.iconBtn, styles.filterBtn]}>
          <Icon
            name="tune-variant"
            size={20}
            color={filterCount > 0 ? colors.primary : colors.gray400}
          />
          {filterCount > 0 && (
            <View style={[styles.filterBadge, {backgroundColor: colors.primary}]}>
              <Text style={styles.filterBadgeText}>{filterCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={[styles.divider, {backgroundColor: colors.border}]} />

        {/* Map/List toggle */}
        <TouchableOpacity
          onPress={() =>
            onToggleViewMode(viewMode === 'map' ? 'list' : 'map')
          }
          style={styles.iconBtn}>
          <Icon
            name={viewMode === 'map' ? 'format-list-bulleted' : 'map-outline'}
            size={22}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Recent searches dropdown */}
      {showRecents && isFocused && recentSearches.length > 0 && (
        <View
          style={[
            styles.recentsContainer,
            {backgroundColor: colors.surface},
            Shadows.md,
          ]}>
          <View style={styles.recentsHeader}>
            <Text style={[styles.recentsTitle, {color: colors.textSecondary}]}>
              Recent Searches
            </Text>
            <TouchableOpacity
              onPress={async () => {
                setRecentSearches([]);
                await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
              }}>
              <Text
                style={[styles.clearAll, {color: colors.primary}]}>
                Clear all
              </Text>
            </TouchableOpacity>
          </View>
          {recentSearches.map((term, index) => (
            <TouchableOpacity
              key={`${term}-${index}`}
              style={styles.recentItem}
              onPress={() => handleRecentPress(term)}>
              <Icon name="history" size={16} color={colors.gray400} />
              <Text
                style={[styles.recentText, {color: colors.textPrimary}]}
                numberOfLines={1}>
                {term}
              </Text>
              <TouchableOpacity
                onPress={e => handleClearRecent(term, e)}
                style={styles.recentClose}>
                <Icon name="close" size={14} color={colors.gray400} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    zIndex: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.md,
    height: 52,
    gap: Spacing.xs,
  },
  input: {
    flex: 1,
    fontSize: FontSize.bodyLarge,
    height: 52,
    paddingVertical: 0,
  },
  iconBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.radiusMd,
  },
  filterBtn: {
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.light.surface,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: FontWeight.bold as any,
    paddingHorizontal: 3,
  },
  divider: {
    width: 1,
    height: 28,
    marginHorizontal: Spacing.xxs,
  },
  recentsContainer: {
    marginTop: Spacing.xs,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    maxHeight: 220,
  },
  recentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  recentsTitle: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  clearAll: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.medium as any,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  recentText: {
    flex: 1,
    fontSize: FontSize.body,
  },
  recentClose: {
    padding: Spacing.xxs,
  },
});

export default SearchBar;
