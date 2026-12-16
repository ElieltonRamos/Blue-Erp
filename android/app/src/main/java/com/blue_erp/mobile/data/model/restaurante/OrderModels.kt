package com.blue_erp.mobile.data.model.restaurante

import com.google.gson.annotations.SerializedName

data class UpdateOrderItemRequest(
    val id: Int? = null,
    val productId: Int,
    val code: String,
    val name: String,
    val quantity: Double,
    val serviceCharge: Double = 0.0,
    @SerializedName("unitPrice") val unitPrice: Double,
    val total: Double,
    val observation: String? = null,
)

data class UpdateOrderRequest(
    val items: List<UpdateOrderItemRequest>,
    val serviceCharge: Double? = null,
    val total: Double
)

data class ProductResponse(
    val id: Int,
    val name: String,
    val code: String,
    val price: Double,
    val oldPrice: Double? = null,
    val unit: String,
    val active: Boolean,
    val quantity: Double? = null,
    val categoryId: Int?
)

data class PaginatedProductResponse(
    val data: List<ProductResponse>,
    val total: Int,
    val page: Int,
    val limit: Int
)