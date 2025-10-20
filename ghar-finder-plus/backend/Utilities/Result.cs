using System.Text.Json.Serialization;

namespace GharKhoj.Api.Utilities
{
    /// <summary>
    /// Generic result wrapper for service operations.
    /// </summary>
    public class Result<T>
    {
        public bool Success { get; init; }
        public T? Value { get; init; }
        public string? Error { get; init; }
        public int StatusCode { get; init; } = 200;

        [JsonIgnore]
        public bool IsFailure => !Success;

        private Result() { }

        public static Result<T> Ok(T value, int statusCode = 200) => new Result<T>
        {
            Success = true,
            Value = value,
            StatusCode = statusCode
        };

        public static Result<T> Fail(string error, int statusCode = 400) => new Result<T>
        {
            Success = false,
            Error = error,
            StatusCode = statusCode
        };
    }
}