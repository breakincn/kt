Component({
  properties: {
    value: { type: Number, value: 0 },
    minTick: { type: Number, value: 0 },
    maxTick: { type: Number, value: 100 },
    stepTick: { type: Number, value: 1 },
    scale: { type: Number, value: 10 },
    decimals: { type: Number, value: 2 },
    bidirectional: { type: Boolean, value: false },
    label: { type: String, value: '' },
    disabled: { type: Boolean, value: false },
    editable: { type: Boolean, value: true }
  },

  data: {
    display: '0',
    minText: '',
    maxText: '',
    leftPct: 0,
    widthPct: 0,
    zeroPct: 0,
    negative: false
  },

  observers: {
    'value, minTick, maxTick, scale, decimals, bidirectional': function () {
      this.refresh()
    }
  },

  lifetimes: {
    attached() {
      this.refresh()
    },
    detached() {
      this.clearTimers()
    }
  },

  methods: {
    refresh() {
      const d = this.data
      const min = Number(d.minTick)
      const max = Number(d.maxTick)
      const span = max - min || 1
      const value = Number(d.value)
      const zero = d.bidirectional ? 0 : min
      const valuePct = Math.max(0, Math.min(100, ((value - min) / span) * 100))
      const zeroPct = Math.max(0, Math.min(100, ((zero - min) / span) * 100))
      const scale = Number(d.scale) || 1
      const decimals = Number(d.decimals) || 0
      this.setData({
        display: (value / scale).toFixed(decimals),
        minText: (min / scale).toFixed(decimals),
        maxText: (max / scale).toFixed(decimals),
        leftPct: Math.min(valuePct, zeroPct),
        widthPct: Math.abs(valuePct - zeroPct),
        zeroPct: zeroPct,
        negative: value < zero
      })
    },

    clearTimers() {
      if (this._emitTimer) clearTimeout(this._emitTimer)
      if (this._repeatTimer) clearInterval(this._repeatTimer)
      this._emitTimer = null
      this._repeatTimer = null
    },

    onValueTap() {
      if (this.data.disabled || !this.data.editable) return
      this.triggerEvent('edit', { value: Number(this.data.value) })
    },

    onTrackStart(event) {
      if (this.data.disabled) return
      this._dragging = true
      this.measureTrack(() => {
        this.handleTouch(event)
      })
    },

    onTrackMove(event) {
      if (this.data.disabled || !this._dragging) return
      this.handleTouch(event)
    },

    onTrackEnd() {
      if (!this._dragging) return
      this._dragging = false
      this.flushPending()
    },

    measureTrack(callback) {
      const query = wx.createSelectorQuery().in(this)
      query
        .select('.ruler-track')
        .boundingClientRect((rect) => {
          if (rect) this._trackRect = rect
          callback()
        })
        .exec()
    },

    handleTouch(event) {
      if (!this._trackRect) return
      const touch = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0])
      if (!touch) return
      const d = this.data
      const rect = this._trackRect
      const ratio = Math.max(0, Math.min(1, (touch.clientX - rect.left) / (rect.width || 1)))
      const min = Number(d.minTick)
      const max = Number(d.maxTick)
      const step = Number(d.stepTick) || 1
      const raw = min + ratio * (max - min)
      const snapped = Math.max(min, Math.min(max, min + Math.round((raw - min) / step) * step))
      if (snapped === Number(d.value) && snapped === this._pendingValue) return
      this._pendingValue = snapped
      this.queuePreview(snapped)
    },

    queuePreview(value) {
      const now = Date.now()
      const emit = () => {
        this._lastEmitAt = now
        this.triggerEvent('change', { value: value })
      }
      if (now - (this._lastEmitAt || 0) >= 32) {
        emit()
      } else if (!this._emitTimer) {
        this._emitTimer = setTimeout(() => {
          this._emitTimer = null
          if (this._pendingValue !== undefined) {
            this.triggerEvent('change', { value: this._pendingValue })
          }
        }, 32)
      }
    },

    flushPending() {
      if (this._pendingValue !== undefined && this._pendingValue !== Number(this.data.value)) {
        this.triggerEvent('change', { value: this._pendingValue })
      }
      this._pendingValue = undefined
    },

    stepBy(delta) {
      const d = this.data
      if (d.disabled) return
      const min = Number(d.minTick)
      const max = Number(d.maxTick)
      const next = Math.max(min, Math.min(max, Number(d.value) + delta))
      if (next === Number(d.value)) return
      this.triggerEvent('change', { value: next })
    },

    onStepTap(event) {
      if (this.data.disabled) return
      if (this._suppressTap) {
        this._suppressTap = false
        return
      }
      const dir = Number(event.currentTarget.dataset.dir) || 1
      this.stepBy(dir * (Number(this.data.stepTick) || 1))
    },

    onStepLongPress(event) {
      if (this.data.disabled) return
      const dir = Number(event.currentTarget.dataset.dir) || 1
      const delta = dir * (Number(this.data.stepTick) || 1) * 10
      this._suppressTap = true
      this.stepBy(delta)
      if (this._repeatTimer) clearInterval(this._repeatTimer)
      this._repeatTimer = setInterval(() => {
        this.stepBy(delta)
      }, 85)
    },

    onStepStop() {
      if (this._repeatTimer) clearInterval(this._repeatTimer)
      this._repeatTimer = null
      if (this._suppressTap) {
        setTimeout(() => {
          this._suppressTap = false
        }, 80)
      }
    }
  }
})
