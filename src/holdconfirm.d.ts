/*! HoldConfirm - https://github.com/monou-jp/holdconfirm | BSD-3-Clause */

declare namespace HoldConfirm {
    export type HoldConfirmMode = 'hold' | 'type' | 'undo' | 'ask';

    /** 既定値として設定できる項目。`HoldConfirm.config()` または `window.HOLDCONFIRM_CONFIG` で指定する */
    export interface HoldConfirmConfig {
        /** 表示する言葉の言語。省略時は `<html lang>` から決める（ja 以外は英語） */
        lang?: 'ja' | 'en' | string;
        /** 長押しの秒数（既定 1.5） */
        seconds?: number;
        /** 取り消せる秒数（既定 5） */
        undo?: number;
        /** 確認の文 */
        message?: string;
        /** 実行ボタンの文字 */
        ok?: string;
        /** やめるボタンの文字 */
        cancel?: string;
        /** 長押しせずに押したときに出す案内 */
        hint?: string;
        /** 入力欄の説明。`{word}` が入力させる言葉に置き換わる */
        typeLabel?: string;
        /** 取り消し時間の文。`{sec}` が残りの秒数に置き換わる */
        undoText?: string;
        /** 取り消しボタンの文字 */
        undoButton?: string;
        /** false にすると、組み込みの CSS を入れない（自分で用意する場合） */
        css?: boolean;
        /** Content-Security-Policy の nonce。省略時は読み込んだ script 要素の nonce を使う */
        nonce?: string;
    }

    export interface HoldConfirmAskOptions {
        /** 確認の文 */
        message?: string;
        /** 指定すると、この言葉を入力するまで実行できない */
        word?: string;
        /** 実行ボタンの文字 */
        ok?: string;
        /** やめるボタンの文字 */
        cancel?: string;
        /** 入力欄の説明。`{word}` が入力させる言葉に置き換わる */
        typeLabel?: string;
    }

    export interface HoldConfirmUndoOptions {
        /** 取り消し時間の間に表示する文 */
        message?: string;
        /** 取り消せる秒数（既定 5） */
        seconds?: number;
        /** 取り消し時間の文。`{sec}` が残りの秒数に置き換わる */
        undoText?: string;
        /** 取り消しボタンの文字 */
        undoButton?: string;
    }

    export interface HoldConfirmEventDetail {
        mode: HoldConfirmMode;
    }

    export interface HoldConfirmStatic {
        readonly version: string;
        /** 確認画面を出す。実行が選ばれたら true */
        ask(options?: HoldConfirmAskOptions): Promise<boolean>;
        /** 取り消せる時間を出す。取り消されずに時間が過ぎたら true */
        undo(options?: HoldConfirmUndoOptions): Promise<boolean>;
        /** 待っている取り消し時間を、今すぐ終える。true なら実行、それ以外は取り消し */
        flush(run?: boolean): void;
        /** 既定値を変える。変更後の設定を返す */
        config(options?: HoldConfirmConfig): Required<Omit<HoldConfirmConfig, 'css' | 'nonce' | 'lang'>> & HoldConfirmConfig;
        /** 入力された言葉が一致するか（全角・半角、空白の違いは同じとみなす） */
        same(input: string, word: string): boolean;
    }
}

declare const HoldConfirm: HoldConfirm.HoldConfirmStatic;

export = HoldConfirm;
export as namespace HoldConfirm;

declare global {
    interface Window {
        HoldConfirm: HoldConfirm.HoldConfirmStatic;
        HOLDCONFIRM_CONFIG?: HoldConfirm.HoldConfirmConfig;
    }
    interface HTMLElementEventMap {
        'holdconfirm:confirm': CustomEvent<HoldConfirm.HoldConfirmEventDetail>;
        'holdconfirm:cancel': CustomEvent<HoldConfirm.HoldConfirmEventDetail>;
        'holdconfirm:start': CustomEvent<HoldConfirm.HoldConfirmEventDetail>;
        'holdconfirm:release': CustomEvent<HoldConfirm.HoldConfirmEventDetail>;
    }
}
