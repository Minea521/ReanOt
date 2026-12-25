import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export interface CartItem {
  id: string
  courseId: string
  courseName: string
  price: number
  image?: string
  quantity: number
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])

  // Add item to cart
  function addToCart(item: CartItem) {
    const existingItem = items.value.find(i => i.courseId === item.courseId)
    if (existingItem) {
      existingItem.quantity += item.quantity
    } else {
      items.value.push(item)
    }
  }

  // Remove item from cart
  function removeFromCart(courseId: string) {
    items.value = items.value.filter(item => item.courseId !== courseId)
  }

  // Update quantity
  function updateQuantity(courseId: string, quantity: number) {
    const item = items.value.find(i => i.courseId === courseId)
    if (item) {
      if (quantity <= 0) {
        removeFromCart(courseId)
      } else {
        item.quantity = quantity
      }
    }
  }

  // Clear cart
  function clearCart() {
    items.value = []
  }

  // Computed properties
  const totalItems = computed(() => items.value.length)
  const totalPrice = computed(() => 
    items.value.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  )
  const itemsCount = computed(() =>
    items.value.reduce((sum, item) => sum + item.quantity, 0)
  )

  return {
    items,
    totalItems,
    totalPrice,
    itemsCount,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart
  }
})
