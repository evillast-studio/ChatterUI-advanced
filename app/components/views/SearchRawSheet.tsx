import { useEffect, useState } from 'react'
import { ScrollView, Text } from 'react-native'

import { Chats } from '@lib/state/Chat'
import { Theme } from '@lib/theme/ThemeManager'
import { mmkv } from '@lib/storage/MMKV'

import BottomSheet, { BottomSheetRef } from './BottomSheet'

interface SearchRawSheetProps {
    ref: BottomSheetRef
}

/** Muestra la información cruda de la última búsqueda web realizada en este chat. */
const SearchRawSheet: React.FC<SearchRawSheetProps> = ({ ref }) => {
    const { color, spacing, fontSize } = Theme.useTheme()
    const { id: chatId } = Chats.useChatState()
    const [rawText, setRawText] = useState('')

    useEffect(() => {
        if (!chatId) return
        const text = mmkv.getString(`websearch-raw-${chatId}`)
        setRawText(text ?? 'Aún no se ha realizado ninguna búsqueda en este chat.')
    }, [chatId])

    return (
        <BottomSheet ref={ref} sheetStyle={{ padding: spacing.xl, maxHeight: '70%' }}>
            <ScrollView>
                <Text
                    selectable
                    style={{
                        color: color.text._200,
                        fontSize: fontSize.m,
                        lineHeight: fontSize.m * 1.5,
                    }}>
                    {rawText}
                </Text>
            </ScrollView>
        </BottomSheet>
    )
}

export default SearchRawSheet
