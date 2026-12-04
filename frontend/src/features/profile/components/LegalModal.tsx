import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Modal } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { openLegalPage } from '@/lib/legal-links';
import { hapticFeedback } from '@/lib/haptics';
import { SettingsRow } from './SettingsRow';
import { useTranslation } from '@/i18n';

type LegalPage = 'privacy' | 'terms' | 'account-deletion';

export interface LegalModalProps {
  visible: boolean;
  onClose: () => void;
}

const DOCUMENTS: {
  page: LegalPage;
  icon: 'shield-checkmark-outline' | 'document-text-outline' | 'trash-outline';
  titleKey: string;
  subtitleKey: string;
  iconColor: string;
  iconBgColor: string;
}[] = [
  {
    page: 'privacy',
    icon: 'shield-checkmark-outline',
    titleKey: 'profile.legalPrivacyTitle',
    subtitleKey: 'profile.legalPrivacySubtitle2',
    iconColor: colors.info,
    iconBgColor: colors.infoBg,
  },
  {
    page: 'terms',
    icon: 'document-text-outline',
    titleKey: 'profile.legalTermsTitle',
    subtitleKey: 'profile.legalTermsSubtitle',
    iconColor: colors.accent,
    iconBgColor: colors.incomeBg,
  },
  {
    page: 'account-deletion',
    icon: 'trash-outline',
    titleKey: 'profile.legalDeletionTitle',
    subtitleKey: 'profile.legalDeletionSubtitle',
    iconColor: colors.danger,
    iconBgColor: colors.expenseBg,
  },
];

export function LegalModal({ visible, onClose }: LegalModalProps) {
  const { t } = useTranslation();

  const handleOpen = async (page: LegalPage) => {
    hapticFeedback.light();
    onClose();
    try {
      await openLegalPage(page);
    } catch (error) {
      Alert.alert(
        t('profile.legalUnavailable'),
        error instanceof Error ? error.message : t('profile.legalOpenError'),
      );
    }
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('profile.legalTitle')}
      subtitle={t('profile.legalSubtitle')}
    >
      <View style={styles.list}>
        {DOCUMENTS.map((doc, index) => (
          <React.Fragment key={doc.page}>
            {index > 0 && <View style={styles.divider} />}
            <SettingsRow
              icon={doc.icon}
              iconColor={doc.iconColor}
              iconBgColor={doc.iconBgColor}
              title={t(doc.titleKey)}
              subtitle={t(doc.subtitleKey)}
              onPress={() => void handleOpen(doc.page)}
            />
          </React.Fragment>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: spacing.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: spacing.lg + 40 + spacing.md,
  },
});
