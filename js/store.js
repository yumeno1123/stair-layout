/**
 * 階段墨出しサポート - 状態管理ストア (js/store.js)
 * 概要: アプリケーションの状態（入力値・トグル状態・チェック選択行）の一元管理とLocalStorage連動
 */

const STORAGE_KEYS = {
    RISER: 'stair_riser',
    TREAD: 'stair_tread',
    STEPS: 'stair_steps',
    OFFSET: 'stair_offset',
    SUMMARY: 'stair_summary',
    DIAGRAM: 'stair_diagram',
    CHECKED: 'stair_checked_steps'
};

class StairStore {
    constructor() {
        this.state = {
            riser: 180,
            tread: 300,
            steps: 10,
            isOffset: false,
            showSummary: false,
            showDiagram: false,
            checkedSteps: new Set()
        };
        this.listeners = [];
    }

    /**
     * LocalStorageから保存状態を復元
     */
    loadSavedState() {
        const savedRiser = localStorage.getItem(STORAGE_KEYS.RISER);
        const savedTread = localStorage.getItem(STORAGE_KEYS.TREAD);
        const savedSteps = localStorage.getItem(STORAGE_KEYS.STEPS);
        const savedOffset = localStorage.getItem(STORAGE_KEYS.OFFSET);
        const savedSummary = localStorage.getItem(STORAGE_KEYS.SUMMARY);
        const savedChecked = localStorage.getItem(STORAGE_KEYS.CHECKED);

        if (savedRiser) this.state.riser = parseFloat(savedRiser) || 180;
        if (savedTread) this.state.tread = parseFloat(savedTread) || 300;
        if (savedSteps) this.state.steps = parseInt(savedSteps) || 10;
        if (savedOffset !== null) this.state.isOffset = (savedOffset === 'true');
        if (savedSummary !== null) this.state.showSummary = (savedSummary === 'true');
        
        // 階段イメージ図解は仕様に基づき起動時デフォルト非表示 (OFF)
        this.state.showDiagram = false;

        if (savedChecked) {
            try {
                const arr = JSON.parse(savedChecked);
                this.state.checkedSteps = new Set(arr);
            } catch (e) {
                this.state.checkedSteps = new Set();
            }
        }
        this.notify();
    }

    /**
     * 現在の状態をLocalStorageへ永続化保存
     */
    saveState() {
        localStorage.setItem(STORAGE_KEYS.RISER, this.state.riser);
        localStorage.setItem(STORAGE_KEYS.TREAD, this.state.tread);
        localStorage.setItem(STORAGE_KEYS.STEPS, this.state.steps);
        localStorage.setItem(STORAGE_KEYS.OFFSET, this.state.isOffset);
        localStorage.setItem(STORAGE_KEYS.SUMMARY, this.state.showSummary);
        localStorage.setItem(STORAGE_KEYS.DIAGRAM, this.state.showDiagram);
        localStorage.setItem(STORAGE_KEYS.CHECKED, JSON.stringify(Array.from(this.state.checkedSteps)));
    }

    /**
     * 現在の状態を取得 (読み取り専用コピー)
     */
    getState() {
        return {
            ...this.state,
            checkedSteps: new Set(this.state.checkedSteps)
        };
    }

    /**
     * 状態を更新してリスナーに通知
     * @param {Object} partialState - 変更された状態のオブジェクト
     */
    setState(partialState) {
        let hasChange = false;
        for (const key in partialState) {
            if (Object.prototype.hasOwnProperty.call(partialState, key)) {
                if (this.state[key] !== partialState[key]) {
                    this.state[key] = partialState[key];
                    hasChange = true;
                }
            }
        }

        // 基本計算結果がOFFになった場合、図解表示もOFFに連動
        if (partialState.showSummary === false) {
            this.state.showDiagram = false;
        }

        if (hasChange) {
            this.saveState();
            this.notify();
        }
    }

    /**
     * 行タップのチェック（ハイライト）トグル
     * @param {number} stepIndex - 段数インデックス (1-indexed)
     */
    toggleCheckedStep(stepIndex) {
        if (this.state.checkedSteps.has(stepIndex)) {
            this.state.checkedSteps.delete(stepIndex);
        } else {
            this.state.checkedSteps.add(stepIndex);
        }
        this.saveState();
        this.notify();
    }

    /**
     * ハイライト選択をすべてクリア
     */
    clearCheckedSteps() {
        if (this.state.checkedSteps.size > 0) {
            this.state.checkedSteps.clear();
            this.saveState();
            this.notify();
        }
    }

    /**
     * 状態変更リスナーを登録
     * @param {Function} listener - 状態更新時にコールバックされる関数
     */
    subscribe(listener) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    /**
     * 全リスナーへ状態更新を通知
     */
    notify() {
        const currentState = this.getState();
        this.listeners.forEach(listener => listener(currentState));
    }
}

// シングルトンインスタンスとしてエクスポート
export const store = new StairStore();
